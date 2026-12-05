require 'test_helper'

module Api
  module V2
    class FarmAccountancyControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      connect_with_token

      test 'show gives the informations of a harvest year' do
        get :show, params: { harvest_year: Campaign.first.harvest_year }
        assert_response :ok
        assert JSON.parse(response.body).is_a?(Hash)
      end

      test 'show needs a harvest year' do
        get :show, params: { harvest_year: '' }
        assert_response :bad_request
      end
    end
  end
end
