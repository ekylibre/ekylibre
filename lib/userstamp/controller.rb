module Userstamp
  module Controller
    # The Userstamp module, when included into a controller, adds an around
    # filter calling <tt>set_stamper</tt> and, even when the action raises,
    # <tt>reset_stamper</tt>: the stamper is stored in the thread.
    # These methods assume a couple of things, but can be re-implemented in your
    # controller to better suite your application.
    #
    # See the documentation for <tt>set_stamper</tt> and <tt>reset_stamper</tt> for
    # specific implementation details.
    def self.included(base) # :nodoc:
      base.send :include, InstanceMethods
      base.around_action :stamp_user
    end

    module InstanceMethods
      private

        def stamp_user
          set_stamper
          yield
        ensure
          reset_stamper
        end

        # The <tt>set_stamper</tt> method as implemented here assumes a couple
        # of things. First, that you are using a +User+ model as the stamper
        # and second that your controller has a <tt>current_user</tt> method
        # that contains the currently logged in stamper. If either of these
        # are not the case in your application you will want to manually add
        # your own implementation of this method to the private section of
        # the controller where you are including the Userstamp module.
        def set_stamper
          User.stamper = current_user
        rescue ActiveRecord::StaleObjectError
          # Concurrent requests can race on the User row via Devise
          # (rememberable cookie refresh, trackable fields). The stamper
          # only needs the id, so fall back to the warden-cached record
          # rather than re-entering the auth strategy chain.
          User.stamper = warden.user(:user)&.id if respond_to?(:warden) && warden
        end

        # The <tt>reset_stamper</tt> method as implemented here assumes that a
        # +User+ model is being used as the stamper. If this is not the case then
        # you will need to manually add your own implementation of this method to
        # the private section of the controller where you are including the
        # Userstamp module.
        def reset_stamper
          User.reset_stamper
        end
      # end private
    end
  end
end
