# Require whichever elevator you're using below here...
#
# require 'apartment/elevators/generic'
# require 'apartment/elevators/domain'
require 'apartment/elevators/subdomain'
require 'apartment/adapters/postgresql_adapter'
#
# Apartment Configuration
#
Apartment.configure do |config|
  # These models will not be multi-tenanted,
  # but remain in the global (public) namespace
  #
  # An example might be a Customer or Tenant model that stores each tenant information
  # ex:
  #
  # config.excluded_models = %w{Tenant}
  #
  config.excluded_models = %w[]

  # use postgres schemas?
  config.use_schemas = true

  # use raw SQL dumps for creating postgres schemas? (only applies with use_schemas set to true)
  config.use_sql = true

  # Postgis default Schema must be "postgis"
  config.persistent_schemas = %w[postgis lexicon]

  # add the Rails environment to database names?
  # config.prepend_environment = false
  # config.append_environment = false
  # supply list of database names for migrations to run on

  config.tenant_names = -> { Ekylibre::Tenant.list }
end

module Apartment
  module Elevators
    # Resolves the tenant from `X-Tenant` header (used by Duke and other
    # service-to-service calls), falling back to the request subdomain so
    # browser navigation (`closeriedesterres.ekylibre.localhost`) keeps working.
    # Inheriting Subdomain reuses its host parsing for the fallback path.
    class Header < Apartment::Elevators::Subdomain
      def parse_tenant_name(request)
        return request.env['HTTP_X_TENANT'] if request.env['HTTP_X_TENANT'].present?
        super
      end
    end

    class SecuredSubdomain < Apartment::Elevators::Subdomain
      def call(env)
        request = Rack::Request.new(env)
        return @app.call(env) if request.path.start_with?('/admin')
        super
      rescue ::Apartment::TenantNotFound
        request = Rack::Request.new(env)
        Rails.logger.error "Apartment Tenant not found: #{subdomain(request.host)}"
        return [404, { 'content-type' => 'text/html' }, [File.read(Rails.root.join('public', '404.html'))]]
      end
    end
  end

  module Adapters
    class PostgresqlSchemaAdapter < Apartment::Adapters::AbstractAdapter
      protected

      def connect_to_new(tenant = nil)
        return reset if tenant.nil?

        # Connections are established lazily since Rails 7.2: connect if needed
        begin
          Apartment.connection.verify!
        rescue ActiveRecord::ConnectionNotEstablished => e
          raise ActiveRecord::StatementInvalid, "Could not establish connection to database for schema #{tenant}: #{e.message}"
        end

        unless Apartment.connection.schema_exists? tenant
          raise TenantNotFound, "Could not find schema #{tenant}. Search path: [#{full_search_path}]"
        end

        @current = tenant.to_s
        Apartment.connection.schema_search_path = full_search_path

        # rescue *rescuable_exceptions
        #   raise TenantNotFound, "One of the following schema(s) is invalid: \"#{tenant}\" #{full_search_path}"
      end
    end

    class PostgresqlSchemaFromSqlAdapter < PostgresqlSchemaAdapter
      # Statements of structure.sql that must not be replayed in tenant schemas
      # (recent pg_dump adds \\restrict / \\unrestrict meta-commands)
      blacklisted = PSQL_DUMP_BLACKLISTED_STATEMENTS + [/CREATE SCHEMA/i, /\\restrict/i, /\\unrestrict/i]
      remove_const(:PSQL_DUMP_BLACKLISTED_STATEMENTS)
      PSQL_DUMP_BLACKLISTED_STATEMENTS = blacklisted.freeze
    end
  end
end

if ENV['TENANT']
  Rails.application.config.middleware.use Apartment::Elevators::Generic, proc { |request|
    next nil if request.path.start_with?('/admin')
    ENV['TENANT']
  }
elsif Rails.env.test?
  Rails.application.config.middleware.use Apartment::Elevators::Generic, proc { |_request| 'test' }
elsif ENV['ELEVATOR'] == 'header'
  Rails.application.config.middleware.use Apartment::Elevators::Header
else
  Rails.application.config.middleware.use Apartment::Elevators::SecuredSubdomain
end

if ENV['HOST_SUBDOMAIN_NAME'].present?
  Apartment::Elevators::SecuredSubdomain.excluded_subdomains = ENV['HOST_SUBDOMAIN_NAME']
end
