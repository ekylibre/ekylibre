require 'test_helper'

module ApplicationCable
  class ConnectionTest < ActionCable::Connection::TestCase
    # Warden session of a signed in user
    FakeWarden = Struct.new(:user) do
      def session_serializer
        self
      end

      def fetch(_scope)
        user
      end
    end

    teardown do
      Ekylibre::Tenant.switch!('test')
    end

    test 'connections are made in the tenant of the subdomain, for the signed in user' do
      user = User.first
      connect '/cable', env: { 'HTTP_HOST' => 'test.ekylibre.farm', 'warden' => FakeWarden.new(user) }
      assert_equal 'test', connection.tenant
      assert_equal user, connection.current_user
    end

    test 'connections without user or known tenant are rejected' do
      assert_reject_connection { connect '/cable', env: { 'HTTP_HOST' => 'test.ekylibre.farm', 'warden' => FakeWarden.new(nil) } }
      assert_reject_connection { connect '/cable', env: { 'HTTP_HOST' => 'unknown.ekylibre.farm', 'warden' => FakeWarden.new(User.first) } }
      assert_reject_connection { connect '/cable', env: { 'HTTP_HOST' => 'ekylibre.farm', 'warden' => FakeWarden.new(User.first) } }
    end
  end
end
