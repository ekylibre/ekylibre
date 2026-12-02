# frozen_string_literal: true

require 'digest'
require 'net/http'
require 'zlib'

module Ekylibre
  class Lexicon
    # Loads the reference data Ekylibre reads locally from the Lexicon package
    # repository (format 3 of the Lexicon v2 packaging: one versioned package
    # per datasource, `index.json` designating the current version of each).
    #
    # The datasources of config/lexicon.yml `local` (and `members` with an API
    # key) are downloaded in db/lexicon/packages/<name>/<version>, checked
    # against their sha256, loaded in a new schema, completed with the tables
    # and columns the application expects (db/lexicon_structure.sql), then
    # swapped with `lexicon` (created when missing) in one
    # transaction: the tenants never see a half-loaded lexicon. Nothing
    # outside the lexicon schema depends on its tables, so the swap is safe.
    class PackageLoader
      class Error < StandardError; end

      CONFIG_FILE = Rails.root.join('config', 'lexicon.yml')
      PUBLIC_REPOSITORY = 'https://lexicon-packages.osfarm.org'
      PUBLIC_API = 'https://lexicon.osfarm.org'
      NEXT_SCHEMA = 'lexicon__next'
      EXPECTED_SCHEMA = 'lexicon__expected'
      EXPECTED_STRUCTURE = Rails.root.join('db', 'lexicon_structure.sql')
      PREVIOUS_SCHEMA = 'lexicon__previous'
      ATTEMPTS = 5

      class << self
        def config
          @config ||= YAML.safe_load_file(CONFIG_FILE).transform_values { |names| Array(names).map(&:to_s) }
        end

        def remote_datasources
          config.fetch('remote', [])
        end
      end

      attr_reader :repository, :api_key

      def initialize(repository: nil, api_key: ENV['LEXICON_API_KEY'].presence, cache_dir: Rails.root.join('db', 'lexicon', 'packages'), output: $stdout)
        @api_key = api_key
        @repository = (repository || default_repository).chomp('/')
        @cache_dir = Pathname.new(cache_dir)
        @output = output
      end

      # Versions designated by the repository for the datasources to load
      def wanted_versions
        index = JSON.parse(http_get("#{repository}/index.json")).fetch('datasources')
        datasources.each_with_object({}) do |name, versions|
          entry = index[name]
          if entry.nil?
            info "#{name}: not served by #{repository}, skipped"
          else
            versions[name] = entry.fetch('current')
          end
        end
      end

      # Versions loaded in the active lexicon schema ({} when none)
      def loaded_versions
        return {} unless connection.table_exists?('lexicon.packages')

        connection.select_rows('SELECT name, version FROM lexicon.packages').to_h
      end

      def up_to_date?
        wanted_versions == loaded_versions
      end

      # Downloads the packages and loads them. With force: false, does nothing
      # when the loaded versions are the wanted ones.
      def load(force: true)
        versions = wanted_versions
        if !force && versions == loaded_versions
          info 'Lexicon is up to date'
          return false
        end

        manifests = versions.filter_map do |name, version|
          directory = download(name, version)
          directory && [name, version, directory, JSON.parse(directory.join('manifest.json').read)]
        end
        build(manifests)
        Ekylibre::Tenant.grant_read_only_access('lexicon') if Ekylibre::Tenant.respond_to?(:grant_read_only_access)
        Lexicon::Remote.reset_local_tables!
        info "Lexicon loaded: #{manifests.map { |name, version| "#{name}@#{version}" }.join(', ')}"
        true
      end

      private

        def connection
          ApplicationRecord.connection
        end

        def default_repository
          url = ENV['LEXICON_PACKAGES_URL'].presence
          return url if url

          # With a key, the bundle of the API also serves the reserved datasources
          if api_key
            "#{ENV.fetch('LEXICON_API_URL', PUBLIC_API).chomp('/')}/bundles/#{ENV.fetch('LEXICON_BUNDLE', 'ekylibre')}"
          else
            PUBLIC_REPOSITORY
          end
        end

        def datasources
          names = self.class.config.fetch('local', [])
          names += self.class.config.fetch('members', []) if api_key
          names.uniq
        end

        # @return [Pathname, nil] the directory of the package, nil when the
        #   repository refuses it (datasource reserved to members)
        def download(name, version)
          directory = @cache_dir.join(name, version)
          return directory if directory.join('manifest.json').file?

          work = @cache_dir.join(name, ".download-#{version}")
          FileUtils.rm_rf(work)
          work.join('data').mkpath
          remote = "#{repository}/#{name}/#{version}"
          %w[manifest.json structure.sql indexes.sql].each { |file| download_file("#{remote}/#{file}", work.join(file)) }
          JSON.parse(work.join('manifest.json').read).fetch('tables').each do |table|
            table.fetch('files').each do |file|
              download_file("#{remote}/#{file['path']}", work.join(file['path']))
              next if Digest::SHA256.file(work.join(file['path'])).hexdigest == file['sha256']

              raise Error.new("#{name}@#{version}: #{file['path']} does not match its checksum")
            end
          end
          FileUtils.mkdir_p(directory.dirname)
          File.rename(work, directory)
          info "#{name}@#{version} downloaded"
          directory
        rescue Forbidden
          info "#{name}: reserved to the members of OSFarm (set LEXICON_API_KEY), skipped"
          nil
        ensure
          FileUtils.rm_rf(work) if work&.exist?
        end

        def build(manifests)
          connection.transaction do
            expected = expected_tables
            connection.execute("DROP SCHEMA IF EXISTS #{NEXT_SCHEMA} CASCADE")
            connection.execute("CREATE SCHEMA #{NEXT_SCHEMA}")
            connection.execute("SET LOCAL search_path TO #{NEXT_SCHEMA}, postgis")
            manifests.each do |name, version, directory, manifest|
              info "Loading #{name}@#{version}..."
              connection.execute(directory.join('structure.sql').read)
              manifest.fetch('tables').each { |table| copy_table(table, directory) }
              connection.execute(directory.join('indexes.sql').read)
            end
            complete_tables(expected)
            merge_translations
            connection.execute("DROP SCHEMA #{EXPECTED_SCHEMA} CASCADE")
            write_meta(manifests)
            connection.execute('SET LOCAL search_path TO DEFAULT')
            connection.execute("DROP SCHEMA IF EXISTS #{PREVIOUS_SCHEMA} CASCADE")
            connection.execute("ALTER SCHEMA lexicon RENAME TO #{PREVIOUS_SCHEMA}") if schema_exists?('lexicon')
            connection.execute("ALTER SCHEMA #{NEXT_SCHEMA} RENAME TO lexicon")
            connection.execute("DROP SCHEMA IF EXISTS #{PREVIOUS_SCHEMA} CASCADE")
          end
        end

        def copy_table(table, directory)
          raw = connection.raw_connection
          table.fetch('files').each do |file|
            raw.copy_data(%(COPY #{NEXT_SCHEMA}."#{table.fetch('name')}" FROM STDIN WITH (FORMAT csv))) do
              Zlib::GzipReader.open(directory.join(file.fetch('path'))) do |gz|
                while (chunk = gz.read(1 << 20))
                  raw.put_copy_data(chunk)
                end
              end
            end
          end
        end

        # Tables and columns the application reads (db/lexicon_structure.sql),
        # read back from a scratch schema of the current transaction, kept
        # until the build is done (missing tables are copied from it)
        def expected_tables
          sql = EXPECTED_STRUCTURE.read
                                  .gsub(/\bSCHEMA IF NOT EXISTS lexicon;/, "SCHEMA #{EXPECTED_SCHEMA};")
                                  .gsub(/\blexicon\./, "#{EXPECTED_SCHEMA}.")
          connection.execute("DROP SCHEMA IF EXISTS #{EXPECTED_SCHEMA} CASCADE")
          connection.execute("SET LOCAL search_path TO #{EXPECTED_SCHEMA}, postgis")
          connection.execute(sql)
          rows = connection.select_rows(<<~SQL)
            SELECT c.relname, a.attname, format_type(a.atttypid, a.atttypmod)
              FROM pg_attribute a
              JOIN pg_class c ON c.oid = a.attrelid AND c.relkind = 'r'
              JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = '#{EXPECTED_SCHEMA}'
             WHERE a.attnum > 0 AND NOT a.attisdropped
             ORDER BY c.relname, a.attnum
          SQL
          rows.group_by(&:first).transform_values { |columns| columns.map { |_table, name, type| [name, type] } }
        end

        # Remote datasets, reserved datasets without key and columns renamed
        # by Lexicon: the application expects them, they are created empty,
        # with their primary keys and indexes (models need the primary key)
        def complete_tables(expected)
          expected.each do |table, columns|
            next if %w[version packages datasource_credits].include?(table)

            if table_exists_in_next?(table)
              present = connection.select_values("SELECT column_name FROM information_schema.columns WHERE table_schema = '#{NEXT_SCHEMA}' AND table_name = #{connection.quote(table)}")
              columns.reject { |name, _type| present.include?(name) }.each do |name, type|
                connection.execute(%(ALTER TABLE #{NEXT_SCHEMA}."#{table}" ADD COLUMN "#{name}" #{type}))
              end
            else
              connection.execute(%(CREATE TABLE #{NEXT_SCHEMA}."#{table}" (LIKE #{EXPECTED_SCHEMA}."#{table}" INCLUDING CONSTRAINTS INCLUDING INDEXES)))
            end
          end
        end

        # The packages split the former master_translations by datasource
        # (variants__translations, units__translations…): the models still
        # read master_translations (belongs_to :translation)
        def merge_translations
          sources = connection.select_values(<<~SQL)
            SELECT c.table_name FROM information_schema.columns c
             WHERE c.table_schema = '#{NEXT_SCHEMA}' AND c.table_name LIKE '%\\_\\_translations'
             GROUP BY c.table_name
            HAVING array_agg(c.column_name::text) @> ARRAY['id', 'fra', 'eng']
          SQL
          return if sources.empty?

          union = sources.map { |table| %(SELECT id, fra, eng FROM #{NEXT_SCHEMA}."#{table}") }.join(' UNION ALL ')
          connection.execute(<<~SQL)
            INSERT INTO #{NEXT_SCHEMA}.master_translations (id, fra, eng)
            SELECT DISTINCT ON (id) id, fra, eng FROM (#{union}) translations
            ON CONFLICT DO NOTHING
          SQL
        end

        def write_meta(manifests)
          connection.execute("CREATE TABLE #{NEXT_SCHEMA}.packages (name varchar PRIMARY KEY, version varchar NOT NULL, scope varchar, loaded_at timestamptz NOT NULL DEFAULT now())")
          connection.execute("CREATE TABLE #{NEXT_SCHEMA}.version (version varchar)")
          connection.execute(<<~SQL)
            CREATE TABLE #{NEXT_SCHEMA}.datasource_credits (datasource varchar, name varchar, url varchar, provider varchar,
                                                           licence varchar, licence_url varchar, updated_at timestamptz)
          SQL
          manifests.each do |name, version, _directory, manifest|
            connection.execute("INSERT INTO #{NEXT_SCHEMA}.packages (name, version, scope) VALUES (#{[name, version, manifest['scope']].map { |v| connection.quote(v) }.join(', ')})")
            Array(manifest['credits']).each do |credit|
              values = [name, credit['name'], credit['url'], credit['provider'], credit['licence'], credit['licence_url'], credit['updated_at']]
              connection.execute("INSERT INTO #{NEXT_SCHEMA}.datasource_credits VALUES (#{values.map { |v| connection.quote(v) }.join(', ')})")
            end
          end
          label = "packages-#{Time.zone.today.strftime('%Y.%m.%d')}"
          connection.execute("INSERT INTO #{NEXT_SCHEMA}.version VALUES (#{connection.quote(label)})")
        end

        def table_exists_in_next?(table)
          connection.select_value("SELECT to_regclass(#{connection.quote("#{NEXT_SCHEMA}.\"#{table}\"")}) IS NOT NULL")
        end

        def schema_exists?(name)
          connection.select_value("SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = #{connection.quote(name)})")
        end

        class Forbidden < StandardError; end

        def http_get(url)
          body = +''
          http_request(url) { |response| response.read_body { |chunk| body << chunk } }
          body
        end

        def download_file(url, destination)
          http_request(url) do |response|
            destination.open('wb') { |file| response.read_body { |chunk| file.write(chunk) } }
          end
        end

        def http_request(url, attempt = 1, &block)
          uri = URI(url)
          request = Net::HTTP::Get.new(uri)
          request['X-API-Key'] = api_key if api_key
          request['User-Agent'] = "Ekylibre/#{Ekylibre.version rescue 'dev'}"
          Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == 'https', open_timeout: 15, read_timeout: 300) do |http|
            http.request(request) do |response|
              case response
              when Net::HTTPSuccess then block.call(response)
              when Net::HTTPUnauthorized, Net::HTTPForbidden then raise Forbidden
              when Net::HTTPTooManyRequests
                raise Error.new("#{url}: allowance exhausted") if attempt >= ATTEMPTS

                sleep(response['Retry-After'].to_i.clamp(1, 120))
                return http_request(url, attempt + 1, &block)
              else
                raise Error.new("#{url}: HTTP #{response.code}")
              end
            end
          end
        end

        def info(message)
          @output&.puts "-- #{message}"
        end
    end
  end
end
