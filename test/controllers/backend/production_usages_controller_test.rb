require 'test_helper'

module Backend
  class ProductionUsagesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      @request.env['HTTP_REFERER'] = 'http://test.ekylibre.farm/backend'
      sign_in(users(:users_001))
    end

    test 'show gives the usage as JSON' do
      usage = Onoma::ProductionUsage.all.first
      get :show, params: { id: usage, format: :json }
      assert_response :success
      assert_equal usage.to_s, JSON.parse(response.body)['name']
    end
  end
end
