require 'test_helper'

module Backend
  class RegistrationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    include ActionMailer::TestHelper

    setup do
      @unapproved = users(:users_003)
      @unapproved.update_column(:signup_at, Time.zone.now)
    end

    def update_request(user, **attributes)
      patch :update, params: { id: user.id, user: {
        first_name: user.first_name,
        last_name: user.last_name,
        language: user.language,
        role_id: user.role&.id || Role.first.id
      }.merge(attributes) }
    end

    test 'index and list show the users waiting for approval' do
      get :index
      assert_response :success
      get :list
      assert_response :success
      assert_includes response.body, @unapproved.email
    end

    test 'edit shows the approval form' do
      get :edit, params: { id: @unapproved.id }
      assert_response :success
    end

    test 'update approves the user and notifies them by email' do
      assert_emails 1 do
        update_request(@unapproved)
      end
      assert_redirected_to backend_registrations_path
      assert_nil @unapproved.reload.signup_at
      assert @unapproved.active_for_authentication?
      assert_equal [@unapproved.email], ActionMailer::Base.deliveries.last.to
    end

    test 'update with invalid data renders the form' do
      assert_no_emails do
        update_request(@unapproved, first_name: '')
      end
      assert_response :success
      assert_not_nil @unapproved.reload.signup_at
    end

    test 'destroy removes the registration' do
      delete :destroy, params: { id: @unapproved.id }
      assert_redirected_to backend_registrations_path
      assert_not User.exists?(@unapproved.id)
    end
  end
end
