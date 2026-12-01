require 'test_helper'
require_relative 'admin_test_helper'

module Admin
  class RestoreControllerTest < ActionController::TestCase
    include AdminTestHelper

    teardown do
      Ekylibre::TaskStatus.delete(Admin::RestoreController::STATUS_KEY)
      FileUtils.rm_f(Rails.root.join('tmp', 'archives', 'restored_farm.zip'))
    end

    test 'create needs an archive with a valid tenant name' do
      post :create, format: :json
      assert_response :unprocessable_entity
      post :create, params: { archive: Rack::Test::UploadedFile.new(StringIO.new('zip'), 'application/zip', original_filename: 'storage.zip') }, format: :json
      assert_response :unprocessable_entity
    end

    test 'create stores the archive and spawns the restoration' do
      file = Tempfile.new(['archive', '.zip'])
      file.write('zip')
      file.close
      archive = Rack::Test::UploadedFile.new(file.path, 'application/zip', original_filename: 'restored_farm.zip')
      spawned = without_spawn { post :create, params: { archive: archive } }
      assert_response :success
      assert_equal 'restored_farm', spawned.first.first['TENANT']
      assert Rails.root.join('tmp', 'archives', 'restored_farm.zip').exist?
    end

    test 'status gives the restoration state' do
      get :status, format: :json
      assert_response :success
      assert_equal 'idle', JSON.parse(response.body)['status']
    end
  end
end
