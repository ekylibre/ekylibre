require 'test_helper'

module Backend
  module Visualizations
    class CultivableZonesVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the cultivable zones' do
        get :show, params: { format: :json }, xhr: true
        assert_response :success
        assert JSON.parse(response.body).key?('series')
      end
    end
  end
end
