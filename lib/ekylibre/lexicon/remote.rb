# frozen_string_literal: true

require 'net/http'

module Ekylibre
  class Lexicon
    # Reads the big geographic datasets of Lexicon (cadastre, hydrography,
    # weather, postal codes…) from the Lexicon API instead of the local
    # `lexicon` schema, where config/lexicon.yml leaves them empty.
    #
    # A model opts in with `include Ekylibre::Lexicon::Remote::Dataset`. While
    # its table is empty, the class methods the application uses on it
    # (`where`, `find_by`, `find`, `none`, `in_bounding_box`,
    # `shape_intersecting`, `buffer_intersecting`, `of_nature`, `of_country`,
    # `of_country_zone`, `for_station_id`, `between`) return a Remote::Relation:
    # the same chain, evaluated by `POST <LEXICON_API_URL>/records/<table>.json`
    # (claudedocs of lexicon-rest-api, `records_endpoint_contract.md`) when
    # enumerated. Records are instances of the model, read-only like every
    # lexicon record. Once the table is loaded locally, the model reads it
    # again with SQL.
    module Remote
      class Unavailable < StandardError; end

      DEFAULT_API = 'https://lexicon.osfarm.org'
      PAGE_SIZE = 1000
      MAX_RECORDS = 5000

      class << self
        # True when the table has no row locally (dataset left to the API)
        def remote?(table_name)
          return false if ENV['LEXICON_REMOTE'] == 'false'

          @local_tables ||= Concurrent::Map.new
          !@local_tables.compute_if_absent(table_name) do
            ApplicationRecord.connection.select_value("SELECT EXISTS (SELECT 1 FROM lexicon.#{ApplicationRecord.connection.quote_table_name(table_name)})")
          rescue ActiveRecord::StatementInvalid
            false
          end
        end

        def reset_local_tables!
          @local_tables = nil
        end

        def client
          @client ||= Client.new
        end

        attr_writer :client
      end

      # HTTP client of the records endpoint, with a cache (reference data)
      class Client
        attr_reader :base_url

        def initialize(base_url: ENV.fetch('LEXICON_API_URL', DEFAULT_API), api_key: ENV['LEXICON_API_KEY'].presence,
                       expires_in: 12.hours)
          @base_url = base_url.chomp('/')
          @api_key = api_key
          @expires_in = expires_in
        end

        # @return [Array<Hash>] the records matching the filters
        def records(table, filters)
          records = []
          offset = 0
          loop do
            page = cached_post(table, filters.merge(limit: PAGE_SIZE, offset: offset))
            records.concat(page.fetch('records'))
            offset = page['next_offset']
            break if offset.nil? || records.size >= MAX_RECORDS
          end
          records
        end

        private

          def cached_post(table, body)
            key = "lexicon/records/#{table}/#{Digest::SHA256.hexdigest(body.to_json)}"
            Rails.cache.fetch(key, expires_in: @expires_in) { post(table, body) }
          rescue Unavailable
            raise
          rescue StandardError => e
            # The cache store is optional (Solid Cache database missing…)
            Rails.logger.warn "[Lexicon::Remote] cache unavailable: #{e.class} #{e.message}"
            post(table, body)
          end

          def post(table, body)
            uri = URI("#{base_url}/records/#{table}.json")
            request = Net::HTTP::Post.new(uri, 'Content-Type' => 'application/json', 'Accept' => 'application/json')
            request['X-API-Key'] = @api_key if @api_key
            request.body = body.to_json
            response = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == 'https', open_timeout: 5, read_timeout: 30) do |http|
              http.request(request)
            end
            raise Unavailable.new("#{uri}: HTTP #{response.code} #{response.body.to_s[0, 200]}") unless response.is_a?(Net::HTTPSuccess)

            JSON.parse(response.body)
          rescue SocketError, SystemCallError, Net::OpenTimeout, Net::ReadTimeout, OpenSSL::SSL::SSLError, JSON::ParserError => e
            raise Unavailable.new("#{uri}: #{e.class} #{e.message}")
          end
      end

      # The chain of scopes of a remote dataset, evaluated by the API
      class Relation
        include Enumerable

        attr_reader :model, :filters

        def initialize(model, filters = {}, order: nil, limit: nil, none: false)
          @model = model
          @filters = filters
          @order = order
          @limit = limit
          @none = none
        end

        def where(conditions = nil, *rest)
          raise ArgumentError.new("#{model.name} is read from the Lexicon API: only hash conditions are supported") unless conditions.is_a?(Hash) && rest.empty?

          conditions.reduce(self) { |relation, (column, value)| relation.with_filter(column.to_s, value) }
        end

        def find_by(conditions)
          where(conditions).limit(1).first
        end

        def find(id)
          find_by(model.id_column => id) || raise(ActiveRecord::RecordNotFound.new("Couldn't find #{model.name} with '#{model.id_column}'=#{id}", model.name))
        end

        def none
          spawn(none: true)
        end

        def in_bounding_box(bounding_box)
          spawn(filters.merge('bbox' => bounding_box_values(bounding_box).join(',')))
        end

        def shape_intersecting(shape)
          spawn(filters.merge('intersects' => ewkt(shape)))
        end
        alias_method :intersecting, :shape_intersecting

        def buffer_intersecting(buffer, *geometries)
          union = geometries.reduce { |geometry, other| other.merge(geometry) }
          spawn(filters.merge('intersects' => ewkt(union), 'buffer' => buffer.to_f))
        end

        def of_nature(nature)
          with_filter('nature', nature.to_s)
        end

        def of_country(country)
          with_filter('country', country.to_s.upcase)
        end

        def of_country_zone(country_zone)
          with_filter('country_zone', country_zone.to_s)
        end

        def for_station_id(station_id)
          with_filter('station_id', station_id.to_s)
        end

        def between(started_at, stopped_at)
          spawn(filters.merge('from' => started_at.iso8601, 'to' => stopped_at.iso8601))
        end

        def order(*args)
          spawn(order: (@order || []) + normalize_order(args))
        end

        def reorder(*args)
          spawn(order: normalize_order(args))
        end

        def limit(count)
          spawn(limit: count)
        end

        def to_a
          @records ||= load_records
        end
        alias_method :load, :to_a
        alias_method :records, :to_a

        def each(&block)
          to_a.each(&block)
        end

        def size
          to_a.size
        end
        alias_method :count, :size
        alias_method :length, :size

        def empty?
          to_a.empty?
        end

        def any?(*args, &block)
          args.empty? && !block ? !empty? : to_a.any?(*args, &block)
        end

        def none?(*args, &block)
          !any?(*args, &block)
        end

        def exists?
          any?
        end

        def first(count = nil)
          count ? to_a.first(count) : to_a.first
        end

        def last(count = nil)
          count ? to_a.last(count) : to_a.last
        end

        def pluck(*columns)
          to_a.map { |record| columns.one? ? record[columns.first] : columns.map { |column| record[column] } }
        end

        def ids
          pluck(model.id_column)
        end

        def method_missing(name, *args, &block)
          return to_a.public_send(name, *args, &block) if Array.method_defined?(name)

          super
        end

        def respond_to_missing?(name, include_private = false)
          Array.method_defined?(name) || super
        end

        protected

          def with_filter(column, value)
            value = value.to_a if value.is_a?(Range) || value.is_a?(Set)
            value = value.map(&:to_s) if value.is_a?(Array)
            spawn(filters.merge(column => value.is_a?(Array) ? value : value.to_s))
          end

        private

          def spawn(filters = @filters, order: @order, limit: @limit, none: @none)
            self.class.new(model, filters, order: order, limit: limit, none: none)
          end

          def load_records
            return [] if @none || filters.empty?

            body = filters.dup
            records = Remote.client.records(model.table_name, body).map { |attributes| instantiate(attributes) }
            records = sort(records) if @order.present?
            @limit ? records.first(@limit) : records
          rescue Unavailable => e
            Rails.logger.error "[Lexicon::Remote] #{model.name}: #{e.message}"
            []
          end

          def instantiate(attributes)
            attributes = attributes.slice(*model.column_names)
            attributes.each do |column, value|
              # Arrays and JSON as the database would give them
              type = model.columns_hash[column]
              attributes[column] = PG::TextEncoder::Array.new.encode(value) if value.is_a?(Array) && type&.array
            end
            model.instantiate(attributes).tap(&:readonly!)
          end

          def sort(records)
            records.sort do |a, b|
              @order.reduce(0) do |result, (column, direction)|
                next result unless result.zero?

                comparison = (a[column] <=> b[column]) || (a[column].nil? ? 1 : -1)
                direction == :desc ? -comparison : comparison
              end
            end
          end

          def normalize_order(args)
            args.flat_map do |arg|
              case arg
              when Hash then arg.map { |column, direction| [column.to_s, direction.to_s.downcase.start_with?('desc') ? :desc : :asc] }
              when String then arg.split(',').map { |part| column, direction = part.strip.split(/\s+/); [column.split('.').last, direction.to_s.casecmp('desc').zero? ? :desc : :asc] }
              else [[arg.to_s, :asc]]
              end
            end
          end

          def bounding_box_values(bounding_box)
            values = bounding_box.respond_to?(:to_bbox_string) ? bounding_box.to_bbox_string : bounding_box
            values = values.join(',') if values.is_a?(Array)
            values.to_s.scan(/-?\d+(?:\.\d+)?(?:e-?\d+)?/i).first(4).map(&:to_f)
          end

          def ewkt(shape)
            geometry = Geo.new_geometry(shape)
            geometry.respond_to?(:to_ewkt) ? geometry.to_ewkt : "SRID=4326;#{geometry.to_text}"
          end
      end

      # Included in the models of the datasets config/lexicon.yml leaves to the API
      module Dataset
        extend ActiveSupport::Concern

        REMOTE_METHODS = %i[where find_by find none in_bounding_box shape_intersecting buffer_intersecting
                            of_nature of_country of_country_zone for_station_id between].freeze

        class_methods do
          def remote?
            Remote.remote?(table_name)
          end

          def remote_relation
            Relation.new(self)
          end

          # The relation methods used on the dataset go to the API while the
          # table is empty
          def remote_dataset!
            REMOTE_METHODS.each do |method_name|
              next unless respond_to?(method_name)

              original = method(method_name)
              define_singleton_method(method_name) do |*args, **options, &block|
                if remote?
                  options.empty? ? remote_relation.public_send(method_name, *args, &block) : remote_relation.public_send(method_name, *args, options, &block)
                else
                  original.call(*args, **options, &block)
                end
              end
            end
          end
        end
      end
    end
  end
end
