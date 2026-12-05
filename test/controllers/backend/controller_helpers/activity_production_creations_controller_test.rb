require 'test_helper'

module Backend
  module ControllerHelpers
    class ActivityProductionCreationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'new gives the form' do
        get :new, params: { cultivable_zone: CultivableZone.first.id }, xhr: true
        assert_response :success
      end

      test 'create redirects to the new production or gives the form again' do
        activity = Activity.first
        post :create, params: { activity_production_creation: { campaign: Campaign.first.id, activity: activity.id, cultivable_zone: CultivableZone.first.id } }, xhr: true
        assert_response :created
        assert_match 'activity_id', response.location

        post :create, params: { activity_production_creation: { campaign: '' } }, xhr: true
        assert_response :bad_request
      end
    end
  end
end
