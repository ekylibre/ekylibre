require 'test_helper'

module Backend
  module Visualizations
    class WeatherStationMapCellsVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the farm and the weather stations' do
        get :show, params: { shape_centroid: 'POINT(1 45)', station_ids: RegisteredWeatherStation.limit(2).pluck(:reference_name), format: :json }, xhr: true
        assert_response :success
      end
    end
  end
end
