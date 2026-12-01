require 'test_helper'
module Backend
  class SettingsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    test 'about shows the versions' do
      get :about
      assert_response :success
      assert_includes response.body, Ekylibre.version.to_s
    end

    test 'list of datasources' do
      get :list_datasources
      assert_response :success
      get :list_datasources, format: :csv
      assert_response :success
    end
  end
end
