require 'test_helper'
module Authentication
  class PasswordsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include ActionMailer::TestHelper

    setup do
      @request.env['devise.mapping'] = Devise.mappings[:user]
      sign_out :user
    end

    test 'new shows the forgotten password form' do
      get :new
      assert_response :success
    end

    test 'create sends the reset instructions' do
      user = users(:users_001)
      assert_emails 1 do
        post :create, params: { user: { email: user.email } }
      end
      assert_response :redirect
      assert user.reload.reset_password_token.present?
    end

    test 'update changes the password with the reset token' do
      user = users(:users_001)
      # Token made without mail: the mailer host is only set by a request
      token = user.send(:set_reset_password_token)
      put :update, params: { user: { reset_password_token: token, password: 'new-password-42', password_confirmation: 'new-password-42' } }
      assert_response :redirect
      assert user.reload.valid_password?('new-password-42')
    end
  end
end
