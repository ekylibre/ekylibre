# frozen_string_literal: true

namespace :document_templates do
  desc 'Converts the custom ODT templates of all tenants (or TENANT) to Liquid HTML'
  task convert: :environment do
    tenants = ENV['TENANT'] ? [ENV['TENANT']] : Ekylibre::Tenant.list
    tenants.each do |tenant|
      Ekylibre::Tenant.switch(tenant) do
        DocumentTemplate.where(managed: false).where.not(file_extension: 'html').find_each do |template|
          status = template.convert_to_html! ? 'converted' : 'NOT converted (the default template of its nature will be used)'
          puts "#{tenant}: template ##{template.id} #{template.name} (#{template.nature}): #{status}"
        end
      end
    end
  end
end
