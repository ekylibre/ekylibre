# Helpers of the migrations (see lib/migration_helper.rb)
ActiveRecord::Migration.send(:include, MigrationHelper::Indexes)
ActiveRecord::ConnectionAdapters::TableDefinition.send(:include, MigrationHelper::Reading)
