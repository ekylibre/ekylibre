require 'test_helper'

class LandingControllerTest < ActionController::TestCase
  test 'show gives the landing page' do
    get :show
    assert_response :success
  end
end
