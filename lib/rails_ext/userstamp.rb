# created_by/updated_by columns of the migrations and stamper of the
# controllers (see lib/userstamp)
ActionController::Base.send(:include, Userstamp::Controller)
ActiveRecord::ConnectionAdapters::TableDefinition.send(:include, Userstamp::MigrationHelper)
