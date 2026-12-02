require 'test_helper'

module Backend
  module Visualizations
    class NonTreatmentAreasVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the areas of the bounds by distance' do
        get :show, params: { format: :json }, xhr: true
        assert_response :success
        get :show, params: { bounds: '-1.0,45.0,1.0,46.0', required_value: 5, add_to_map: '5', format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
