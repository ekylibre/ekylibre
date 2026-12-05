require 'test_helper'
module Backend
  class ToursControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    test 'finish marks the tour as finished for the user' do
      post :finish, params: { id: 'dashboard' }
      assert_response :ok
      assert users(:users_001).preference('interface.tours.dashboard.finished', false, :boolean).value
    end

    test 'finish without tour is not found' do
      post :finish, params: { id: ' ' }
      assert_response :not_found
    end
  end
end
