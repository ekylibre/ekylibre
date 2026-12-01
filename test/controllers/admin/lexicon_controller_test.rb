require 'test_helper'
require_relative 'admin_test_helper'

module Admin
  class LexiconControllerTest < ActionController::TestCase
    include AdminTestHelper

    teardown do
      Ekylibre::TaskStatus.delete(Admin::LexiconController::STATUS_KEY)
    end

    test 'available lists the versions' do
      Ekylibre::Lexicon.stub(:available_versions, ['5.0.0']) do
        get :available, format: :json
      end
      assert_response :success
      assert_equal ['5.0.0'], JSON.parse(response.body)['versions']
    end

    test 'operations need a valid version' do
      %i[download activate remove].each do |action|
        post action, params: { version: '../5.0' }, format: :json
        assert_response :unprocessable_entity
      end
    end

    test 'operations spawn their task' do
      %i[download activate remove].each do |action|
        spawned = without_spawn { post action, params: { version: '5.0.0', keep: 'true' }, format: :json }
        assert_response :success
        assert spawned.any?, "#{action} must spawn its task"
        Ekylibre::TaskStatus.delete(Admin::LexiconController::STATUS_KEY)
      end
      get :status, format: :json
      assert_response :success
    end
  end
end
