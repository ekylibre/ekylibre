require 'test_helper'

module Backend
  module VariantCategories
    class EquipmentCategoriesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        @request.env['HTTP_REFERER'] = 'http://test.ekylibre.farm/backend'
        sign_in(users(:users_001))
      end

      test 'index, list, pick and import from the lexicon' do
        assert_lexicon_import(::VariantCategories::EquipmentCategory)
      end
    end
  end
end
