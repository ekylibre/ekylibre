require 'test_helper'

module Backend
  module Visualizations
    class RidesVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      # RideMap is provided by a plugin (it is not defined by the application)
      test 'show gives the path of a ride' do
        skip('RideMap is provided by a plugin') unless defined?(::RideMap)
        ride = create(:ride)
        get :show, params: { ride_id: ride.id, format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
