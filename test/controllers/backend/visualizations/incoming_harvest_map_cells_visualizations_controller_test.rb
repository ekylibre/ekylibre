require 'test_helper'

module Backend
  module Visualizations
    class IncomingHarvestMapCellsVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the incoming harvests of the campaign' do
        get :show, params: { campaigns: Campaign.first.id, format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
