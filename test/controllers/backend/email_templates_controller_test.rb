require 'test_helper'

module Backend
  class EmailTemplatesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions except: :load,
                               records: -> { %w[A B].map { |l| EmailTemplate.create!(name: "Template #{l}", nature: 'sales_estimate', body: "<p>Hello {{client_full_name}} #{l}</p>") } }

    test 'load replaces the templates by the default ones of the language' do
      EmailTemplate.create!(name: 'Obsolete', nature: 'sales_estimate', body: '<p>Old</p>')
      post :load
      assert_redirected_to action: :index
      assert_not EmailTemplate.exists?(name: 'Obsolete')
      assert EmailTemplate.where(nature: 'sales_estimate').any?
    end
  end
end
