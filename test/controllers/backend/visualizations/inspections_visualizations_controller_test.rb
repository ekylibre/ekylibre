require 'test_helper'

module Backend
  module Visualizations
    class InspectionsVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the inspections of a dimension' do
        get :show, params: { format: :json }, xhr: true
        assert_response :success
        get :show, params: { dimension: 'items_count', inspections_ids: Inspection.limit(2).pluck(:id).join(','), format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
