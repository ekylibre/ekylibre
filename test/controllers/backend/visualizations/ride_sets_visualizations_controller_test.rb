require 'test_helper'

module Backend
  module Visualizations
    class RideSetsVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      # RideSetMap is provided by a plugin (it is not defined by the application)
      test 'show gives the rides of a ride set' do
        skip('RideSetMap is provided by a plugin') unless defined?(::RideSetMap)
        ride_set = create(:ride_set)
        create(:ride, ride_set: ride_set)
        get :show, params: { ride_set_id: ride_set.id, format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
