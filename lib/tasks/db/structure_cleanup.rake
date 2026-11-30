# frozen_string_literal: true

# pg_dump writes `CREATE SCHEMA public|postgis|lexicon;` and, since 13.22,
# `\restrict`/`\unrestrict` lines that older psql clients reject; pg_dump 17
# writes `SET transaction_timeout`, unknown to PostgreSQL 13. The
# kartoza/postgis databases already hold the public and postgis schemas, so
# db:prepare could not load db/structure.sql on a new database, nor on an
# empty one (db:prepare does not run db:extensions). The dumps are cleaned
# after each dump so they load anywhere.
namespace :db do
  # Same extensions as Ekylibre::Schema.setup_extensions
  DB_STRUCTURE_EXTENSIONS = <<~SQL
    CREATE EXTENSION IF NOT EXISTS postgis SCHEMA postgis;
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp" SCHEMA postgis;
    CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA postgis;
    CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA postgis;
  SQL

  namespace :structure do
    desc 'Make db/*structure.sql loadable on a database that already holds its schemas'
    task :clean do
      Dir[Rails.root.join('db', '*structure.sql')].each do |path|
        sql = File.read(path)
        cleaned = sql.gsub(/^CREATE SCHEMA (\w+);$/, 'CREATE SCHEMA IF NOT EXISTS \1;')
                     .gsub(/^\\(un)?restrict .*\n/, '')
                     .gsub(/^SET transaction_timeout = 0;\n/, '')
        unless cleaned.include?(DB_STRUCTURE_EXTENSIONS.lines.first)
          cleaned = cleaned.sub("CREATE SCHEMA IF NOT EXISTS postgis;\n", "CREATE SCHEMA IF NOT EXISTS postgis;\n\n#{DB_STRUCTURE_EXTENSIONS}")
        end
        File.write(path, cleaned) unless cleaned == sql
      end
    end
  end
end

Rake::Task['db:schema:dump'].enhance { Rake::Task['db:structure:clean'].invoke } if Rake::Task.task_defined?('db:schema:dump')
