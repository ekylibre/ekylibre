require 'test_helper'

module Backend
  class RideSetsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions only: %i[index list list_rides show destroy], records: -> { [create(:ride_set), create(:ride_set)] }

    test 'index gives the integration state' do
      get :index, params: { ride_set_job_notify: 'Synchronized' }
      assert_response :success
      ride_set = create(:ride_set)
      create(:ride, ride_set: ride_set)
      get :list_rides, params: { id: ride_set.id }
      assert_response :success
    end
  end
end
