# Signs in the admin (HTTP Basic, admin/admin in test) and keeps the
# subprocesses of the admin tasks from being spawned
module AdminTestHelper
  extend ActiveSupport::Concern

  included do
    setup do
      @request.env['HTTP_AUTHORIZATION'] = ActionController::HttpAuthentication::Basic.encode_credentials('admin', 'admin')
    end
  end

  # Runs the block without spawning the rake tasks, returns their arguments
  def without_spawn
    spawned = []
    Process.stub(:spawn, ->(*args, **_options) { spawned << args; 4242 }) do
      Process.stub(:detach, nil) { yield }
    end
    spawned
  end
end
