require 'test_helper'

module Backend
  # A protected record refusing a destroy (here through a dependent cascade)
  # is reported with a notification instead of an error page
  class ProtectedRecordsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    tests Backend::TeamsController

    setup do
      sign_in(create(:user))
    end

    test 'refused destroys are notified' do
      team = Team.first
      team.define_singleton_method(:destroy) { raise Ekylibre::Record::RecordNotDestroyable.new('Record cannot be destroyed') }
      @controller.stub(:restfully_find, team) do
        delete :destroy, params: { id: team.id }
      end
      assert_redirected_to action: :index
      assert flash[:notifications]['error'].present?, 'An error must be notified'
      assert Team.exists?(team.id)
    end
  end
end
