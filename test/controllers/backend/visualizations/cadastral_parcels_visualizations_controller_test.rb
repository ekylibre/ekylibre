require 'test_helper'

module Backend
  module Visualizations
    class CadastralParcelsVisualizationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        sign_in(users(:users_001))
      end

      test 'show gives the cadastral parcels of the bounds' do
        get :show, params: { format: :json }, xhr: true
        assert_response :success
        get :show, params: { bounds: '-1.0,45.0,1.0,46.0', add_to_map: true, format: :json }, xhr: true
        assert_response :success
        assert JSON.parse(response.body).key?('series')
      end

      test 'bounds are numbers only' do
        assert_raises(ArgumentError) do
          get :show, params: { bounds: '0,0,1,1); DROP TABLE users; --', format: :json }, xhr: true
        end
      end
    end
  end
end
