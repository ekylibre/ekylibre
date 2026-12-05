# frozen_string_literal: true

# Base class of the application jobs. The tenant is carried by every job, see
# config/initializers/active_job_tenant.rb.
class ApplicationJob < ActiveJob::Base
end
