# frozen_string_literal: true

module Ekylibre
  # Application events plugins and integrations subscribe to.
  #
  #   Ekylibre::Hook.subscribe(:every_hour) { ... }
  #   Ekylibre::Hook.publish(:campaign_closing, campaign_id: id)
  #
  # Subscribers run synchronously, in their subscription order. An error of
  # a subscriber is reported (Rails.error) without stopping the publisher nor
  # the other subscribers: a plugin cannot break a save or a scheduled job.
  class Hook
    @subscriptions = {}.with_indifferent_access

    class << self
      # Publish a given event/message
      def publish(message, data = {})
        subscribers = @subscriptions[message]
        return if subscribers.blank?

        Rails.logger.debug { "Publish #{message} to #{subscribers.size} subscriber(s)" }
        subscribers.dup.each do |block|
          Rails.error.handle(context: { hook: message.to_s }) do
            block.arity >= 1 ? block.call(data) : block.call
          end
        end
      end

      # Subscribe to a given event/message, returns the subscriber
      def subscribe(message, proc = nil, &block)
        subscriber = proc.respond_to?(:call) ? proc : block
        raise ArgumentError.new('Need block or proc') unless subscriber

        (@subscriptions[message] ||= []) << subscriber
        subscriber
      end

      def unsubscribe(message, subscriber)
        @subscriptions[message]&.delete(subscriber)
      end

      def subscribers(message)
        @subscriptions[message] || []
      end
    end
  end
end
