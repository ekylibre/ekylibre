require 'test_helper'

module Backend
  class SaleContractNaturesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions except: :destroy

    test 'destroy removes an unused nature' do
      nature = SaleContractNature.create!(name: 'Unused nature')
      delete :destroy, params: { id: nature.id }
      assert_response :redirect
      assert_not SaleContractNature.exists?(nature.id)
    end
  end
end
