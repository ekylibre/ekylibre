class Admin::BaseController < ActionController::Base
  before_action :authenticate_admin!
  layout 'admin'

  private

  # Credentials come from ADMIN_USERNAME/ADMIN_PASSWORD. Without them, the
  # admin is closed, except in development and test where admin/admin is used
  def authenticate_admin!
    expected_username, expected_password = admin_credentials
    return head(:forbidden) if expected_username.blank? || expected_password.blank?

    authenticate_or_request_with_http_basic('Ekylibre Admin') do |username, password|
      ActiveSupport::SecurityUtils.secure_compare(username, expected_username) &
        ActiveSupport::SecurityUtils.secure_compare(password, expected_password)
    end
  end

  def admin_credentials
    default = Rails.env.local? ? 'admin' : nil
    [ENV['ADMIN_USERNAME'].presence || default, ENV['ADMIN_PASSWORD'].presence || default]
  end
end
