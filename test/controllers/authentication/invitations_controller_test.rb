require 'test_helper'
module Authentication
  class InvitationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      @request.env['devise.mapping'] = Devise.mappings[:user]
      sign_out :user
      @invited = User.invite!(email: 'invited.user@ekylibre.org', first_name: 'Invited', last_name: 'User', language: 'eng', role: Role.first) do |user|
        user.skip_invitation = true
      end
    end

    test 'edit shows the acceptance form with the authentication layout' do
      get :edit, params: { invitation_token: @invited.raw_invitation_token }
      assert_response :success
      assert_template layout: 'authentication'
    end

    test 'edit without a valid token redirects' do
      get :edit, params: { invitation_token: 'unknown' }
      assert_response :redirect
    end

    test 'update accepts the invitation' do
      put :update, params: { user: { invitation_token: @invited.raw_invitation_token, password: 'invited-pass-42', password_confirmation: 'invited-pass-42' } }
      assert_response :redirect
      assert @invited.reload.invitation_accepted_at.present?
    end
  end
end
