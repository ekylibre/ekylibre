# Devise and the registration mailer need a sender to deliver mails. Set here,
# before the initializers, since `bin/rails test` without arguments boots the
# application (test:prepare) before the test helper is loaded
ENV['MAILER_SENDER'] ||= 'no-reply@ekylibre.org'
# Integrations (plugins) encrypt their parameters: a fixed throwaway key, only
# for the tests (32 bytes encoded in base64)
ENV['INTEGRATION_CIPHER_BASE64_KEY'] ||= 'dGVzdC1rZXktZm9yLWludGVncmF0aW9uLWNpcGhlcjE='

Rails.application.configure do
  # The test database is prepared with `rake db:test:load_postgis_structure` (structure.sql
  # needs the PostGIS extensions to exist first), not reloaded automatically.
  config.active_record.maintain_test_schema = false

  # Settings specified here will take precedence over those in config/application.rb.

  # The test environment is used exclusively to run your application's
  # test suite. You never need to work with it otherwise. Remember that
  # your test database is "scratch space" for the test suite and is wiped
  # and recreated between test runs. Don't rely on the data there!
  config.cache_classes = true

  # Do not eager load code on boot. This avoids loading your whole application
  # just for the purpose of running a single test. If you are using a tool that
  # preloads Rails for running tests, you may have to set it to true.
  config.eager_load = false

  # Configure public file server for tests with Cache-Control for performance.
  config.public_file_server.enabled = true
  config.public_file_server.headers = {
    'Cache-Control' => "public, max-age=#{1.hour.to_i}"
  }

  # Show full error reports and disable caching.
  config.consider_all_requests_local       = true
  config.action_controller.perform_caching = false

  # Raise exceptions instead of rendering exception templates.
  config.action_dispatch.show_exceptions = false

  # Disable request forgery protection in test environment.
  config.action_controller.allow_forgery_protection = false
  # config.action_mailer.perform_caching = false

  # Store uploaded files on the local file system in a temporary directory
  config.active_storage.service = :test

  config.action_mailer.perform_caching = false

  # Tell Action Mailer not to deliver emails to the real world.
  # The :test delivery method accumulates sent emails in the
  # ActionMailer::Base.deliveries array.
  config.action_mailer.delivery_method = :test

  # Randomize the order test cases are executed.
  config.active_support.test_order = :random

  # Print deprecation notices to the stderr.
  config.active_support.deprecation = :silence

  # Raises error for missing translations
  # config.action_view.raise_on_missing_translations = true

  # Jobs are only enqueued in tests (see ActiveJob::TestHelper)
  config.active_job.queue_adapter = :test
end
