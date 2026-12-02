require 'test_helper'
require_relative 'admin_test_helper'

module Admin
  class DemoControllerTest < ActionController::TestCase
    include AdminTestHelper

    teardown do
      Admin::LoadDemoJob.reset!
    end

    test 'load spawns the demo loading' do
      spawned = without_spawn { post :load_demo, format: :json }
      assert_response :success
      assert_includes spawned.first, 'admin:demo:load'
      assert_equal 'cloning', JSON.parse(response.body)['status']
    end

    test 'status gives the loading state' do
      get :status, format: :json
      assert_response :success
      assert JSON.parse(response.body).key?('status')
    end
  end
end
