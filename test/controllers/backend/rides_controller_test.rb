require 'test_helper'

module Backend
  class RidesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions only: %i[index list show destroy], records: -> { ride_set = create(:ride_set); [create(:ride, ride_set: ride_set), create(:ride, ride_set: ride_set)] }

    test 'rides are searched by number' do
      ride = create(:ride)
      get :list, params: { q: ride.number }
      assert_response :success
    end
  end
end
