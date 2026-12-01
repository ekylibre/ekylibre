require 'test_helper'

module Backend
  class PurchasesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      @request.env['HTTP_REFERER'] = 'http://test.ekylibre.farm/backend'
      sign_in(users(:users_001))
    end

    test 'show redirects to the page of the purchase nature' do
      purchase = Purchase.first
      get :show, params: { id: purchase.id }
      assert_redirected_to controller: purchase.model_name.route_key, action: :show, id: purchase.id
    end
  end
end
