require 'test_helper'

module Backend
  module Visualizations
    class StockContainerMapCellsVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the stock containers' do
        get :show, params: { campaigns: Campaign.first.id, visualization: 'nature', format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
