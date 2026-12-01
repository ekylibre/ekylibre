require 'test_helper'

module Authentication
  class RegistrationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include ActionMailer::TestHelper

    setup do
      @request.env['devise.mapping'] = Devise.mappings[:user]
      sign_out :user
    end

    def sign_up_request
      post :create, params: { user: {
        first_name: 'Robert',
        last_name: 'Tee',
        email: 'robert.tee@ekylibre.org',
        password: 'robert00',
        password_confirmation: 'robert00',
        language: 'eng'
      } }
    end

    test 'new shows the sign up form' do
      get :new
      assert_response :success
    end

    test 'create makes a user waiting for approval' do
      sign_up_request
      user = User.find_by(email: 'robert.tee@ekylibre.org')
      assert_not_nil user
      assert_equal %w[Robert Tee eng], [user.first_name, user.last_name, user.language]
      assert_not_nil user.signup_at
      assert_not user.active_for_authentication?
      assert_response :redirect
    end

    test 'create notifies the administrators by email' do
      assert_emails 1 do
        sign_up_request
      end
      mail = ActionMailer::Base.deliveries.last
      assert_equal User.administrators.pluck(:email).sort, mail.to.sort
    end

    test 'create with invalid data renders the form again' do
      assert_no_emails do
        post :create, params: { user: { first_name: 'Robert', email: 'not-an-email', password: 'x', password_confirmation: 'y' } }
      end
      # Forms are not submitted by Turbo: the invalid form is rendered with 200
      assert_response :success
      assert_nil User.find_by(email: 'not-an-email')
    end
  end
end
