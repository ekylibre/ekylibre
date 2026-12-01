require 'test_helper'
require_relative 'admin_test_helper'

module Admin
  class TenantsControllerTest < ActionController::TestCase
    include AdminTestHelper

    teardown do
      Admin::CreateTenantJob.reset!
    end

    test 'the admin needs credentials' do
      @request.env.delete('HTTP_AUTHORIZATION')
      get :index
      assert_response :unauthorized
      @request.env['HTTP_AUTHORIZATION'] = ActionController::HttpAuthentication::Basic.encode_credentials('admin', 'wrong')
      get :index
      assert_response :unauthorized
    end

    test 'the admin is closed without credentials outside development and test' do
      @request.env.delete('HTTP_AUTHORIZATION')
      Rails.env.stub(:local?, false) do
        with_env('ADMIN_USERNAME' => nil, 'ADMIN_PASSWORD' => nil) do
          get :index
          assert_response :forbidden
        end
        with_env('ADMIN_USERNAME' => 'root', 'ADMIN_PASSWORD' => 'secret') do
          @request.env['HTTP_AUTHORIZATION'] = ActionController::HttpAuthentication::Basic.encode_credentials('root', 'secret')
          get :new
          assert_response :success
        end
      end
    end

    test 'index lists the tenants' do
      get :index
      assert_response :success
      assert_includes response.body, 'test'
    end

    test 'new gives the creation form' do
      get :new
      assert_response :success
    end

    test 'create checks the name then spawns the creation' do
      post :create, params: { tenant: { name: '  ' } }, format: :json
      assert_response :unprocessable_entity
      post :create, params: { tenant: { name: 'storage' } }, format: :json
      assert_response :unprocessable_entity
      post :create, params: { tenant: { name: 'test' } }, format: :json
      assert_response :unprocessable_entity

      spawned = without_spawn { post :create, params: { tenant: { name: 'New Farm', email: 'farmer@example.org', password: 'secret12' } }, format: :json }
      assert_response :success
      assert_equal 'new_farm', JSON.parse(response.body)['tenant']
      assert_equal 'new_farm', spawned.first.first['TENANT_NAME']
      assert_includes spawned.first, 'admin:tenant:create'

      get :create_status, format: :json
      assert_equal 'running', JSON.parse(response.body)['status']
      post :create, params: { tenant: { name: 'other' } }, format: :json
      assert_response :conflict

      delete :clear_create_status
      assert_response :no_content
    end

    test 'dump spawns the archive task and reports its state' do
      spawned = without_spawn { post :dump, params: { id: 'test' }, format: :json }
      assert_response :success
      assert_equal 'test', spawned.first.first['TENANT']

      get :dump_status, params: { id: 'test' }, format: :json
      assert_response :success
      assert JSON.parse(response.body).key?('status')
    ensure
      Ekylibre::TaskStatus.delete('ekylibre:admin:dump:test')
    end

    test 'dump download gives an existing archive only' do
      get :dump_download, params: { id: 'unknown_farm' }
      assert_response :not_found

      archive = Rails.root.join('tmp', 'archives', 'admin_test_farm.zip')
      FileUtils.mkdir_p(archive.dirname)
      File.write(archive, 'zip')
      get :dump_download, params: { id: 'admin_test_farm' }
      assert_response :success
      assert_equal 'zip', response.body
    ensure
      FileUtils.rm_f(archive) if archive
    end

    test 'names of tenants cannot reach other paths' do
      get :dump_download, params: { id: '../../config/secrets' }
      assert_response :not_found
      delete :destroy, params: { id: '../x' }
      assert_response :not_found
    end

    test 'destroy drops the tenant' do
      dropped = []
      Ekylibre::Tenant.stub(:drop, ->(name) { dropped << name }) do
        delete :destroy, params: { id: 'old_farm' }
      end
      assert_redirected_to admin_root_path
      assert_equal ['old_farm'], dropped

      Ekylibre::Tenant.stub(:drop, ->(_name) { raise 'Locked' }) do
        delete :destroy, params: { id: 'old_farm' }
      end
      assert_redirected_to admin_root_path
      assert_match 'Locked', flash[:error]
    end

    private

      def with_env(values)
        previous = values.keys.to_h { |key| [key, ENV[key]] }
        values.each { |key, value| ENV[key] = value }
        yield
      ensure
        previous.each { |key, value| ENV[key] = value }
      end
  end
end
