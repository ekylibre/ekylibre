require 'test_helper'

module Upgrade
  # Redirections of remote non-GET requests are given in headers, followed
  # with a Turbo visit by lib/ujs, like the turbolinks gem did
  class XhrRedirectionTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    tests Backend::TeamsController

    setup do
      sign_in(create(:user))
      @team = Team.first
    end

    test 'XHR update redirection is given in headers' do
      patch :update, xhr: true, params: { id: @team.id, team: { name: 'Remote team' } }
      assert_response :success
      assert_empty response.body
      assert response.headers['X-Xhr-Redirect'].present?
      assert_equal 'replace', response.headers['X-Xhr-Redirect-Action']
      assert_nil response.headers['Location']
      assert_equal 'Remote team', @team.reload.name
    end

    test 'normal update redirection is unchanged' do
      patch :update, params: { id: @team.id, team: { name: 'Normal team' } }
      assert_response :redirect
      assert_nil response.headers['X-Xhr-Redirect']
    end

    test 'XHR GET requests are not changed' do
      get :edit, xhr: true, params: { id: @team.id }
      assert_nil response.headers['X-Xhr-Redirect']
    end
  end
end
