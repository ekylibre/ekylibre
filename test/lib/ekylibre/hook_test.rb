require 'test_helper'

module Ekylibre
  class HookTest < Ekylibre::Testing::ApplicationTestCase
    teardown do
      Array(@subscribers).each { |subscriber| Hook.unsubscribe(:hook_test, subscriber) }
    end

    test 'subscribers receive the data of the event' do
      received = []
      subscribe { |data| received << data }
      subscribe { received << :without_data }

      Hook.publish(:hook_test, id: 3)

      assert_equal [{ id: 3 }, :without_data], received
    end

    test 'an error of a subscriber stops neither the publisher nor the other subscribers' do
      received = []
      subscribe { raise 'Broken plugin' }
      subscribe { |data| received << data }

      reported = []
      subscriber = Object.new
      subscriber.define_singleton_method(:report) { |error, **| reported << error }
      Rails.error.subscribe(subscriber)
      begin
        assert_nothing_raised { Hook.publish(:hook_test, id: 4) }
      ensure
        Rails.error.unsubscribe(subscriber)
      end

      assert_equal [{ id: 4 }], received
      assert_equal ['Broken plugin'], reported.map(&:message)
    end

    test 'unsubscribed blocks are not called anymore' do
      received = []
      subscriber = subscribe { received << :called }
      Hook.unsubscribe(:hook_test, subscriber)

      Hook.publish(:hook_test)

      assert_empty received
    end

    private

      def subscribe(&block)
        (@subscribers ||= []) << Hook.subscribe(:hook_test, &block)
        @subscribers.last
      end
  end
end
