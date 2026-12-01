require 'test_helper'

module Api
  module V1
    class UsersControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      connect_with_token

      test 'show gives the profile of the current user' do
        get :show, params: { format: :json }
        assert_response :ok
        user = User.find_by(email: 'admin@ekylibre.org')
        assert_equal user.worker&.id, JSON.parse(response.body)['worker_id']
      end
    end
  end
end
