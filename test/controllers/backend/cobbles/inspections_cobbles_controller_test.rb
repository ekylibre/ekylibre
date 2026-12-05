require 'test_helper'

module Backend
  module Cobbles
    class InspectionsCobblesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the inspected crops of an activity' do
        activity = Inspection.first&.activity || Activity.first
        get :show, params: { id: activity.id }
        assert_response :success
      end
    end
  end
end
