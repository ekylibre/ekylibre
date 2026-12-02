require 'test_helper'
module Api
  module V1
    class InterventionTargetsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      connect_with_token

      test 'show gives the target with its working zone' do
        target = InterventionTarget.where.not(working_zone: nil).first || InterventionTarget.first
        get :show, params: { id: target.id }
        assert_response :ok
        json = JSON.parse(response.body)
        assert_equal target.id, json['id']
        assert json.key?('working_zone')
      end

      test 'show of an unknown target is not found' do
        get :show, params: { id: 0 }
        assert_response :not_found
      end
    end
  end
end
