# frozen_string_literal: true

# Every job (application jobs, but also the Active Storage analyze and purge
# jobs, mailer deliveries…) serializes the tenant current at enqueue time and
# switches to it before performing (replaces the apartment-sidekiq
# middleware; works with any ActiveJob backend).
ActiveSupport.on_load(:active_job) do
  attr_writer :tenant

  def tenant
    @tenant ||= Ekylibre::Tenant.current_name
  end

  prepend(Module.new do
    def serialize
      super.merge('tenant' => tenant)
    end

    def deserialize(job_data)
      super
      self.tenant = job_data['tenant']
    end
  end)

  around_perform do |job, block|
    if job.tenant.blank? || Ekylibre::Tenant.default?(job.tenant)
      block.call
    else
      Ekylibre::Tenant.switch(job.tenant) { block.call }
    end
  end
end
