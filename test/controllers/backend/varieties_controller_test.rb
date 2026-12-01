require 'test_helper'

module Backend
  class VarietiesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      @request.env['HTTP_REFERER'] = 'http://test.ekylibre.farm/backend'
      sign_in(users(:users_001))
    end

    test 'selection gives the varieties of a specie' do
      get :selection, params: { specie: 'triticum', format: :json }
      assert_response :success
      assert JSON.parse(response.body).any?
    end
  end
end
