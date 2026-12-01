require 'test_helper'

module Upgrade
  # The user stamping records is kept in the thread during the action only
  class UserstampTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    tests Backend::ProductNatureVariantsController

    setup do
      @user = create(:user)
      sign_in(@user)
    end

    test 'stamper is the current user during the action and is reset after it' do
      stamper = nil
      controller = @controller
      controller.stub(:index, -> { stamper = User.stamper; controller.send(:head, :ok) }) do
        get :index
      end
      assert_equal @user.id, stamper.is_a?(User) ? stamper.id : stamper
      assert_nil User.stamper
    end

    test 'stamper is reset when the action raises' do
      @controller.stub(:index, -> { raise ArgumentError, 'boom' }) do
        assert_raises(ArgumentError) { get :index }
      end
      assert_nil User.stamper, 'The next records of the thread must not be stamped with this user'
    end
  end
end
