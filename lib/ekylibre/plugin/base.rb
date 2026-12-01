# frozen_string_literal: true

module Ekylibre
  class Plugin
    # Object registered in Ekylibre::Application.instance.plugins by a plugin
    # (any object answering +themes+ will do)
    class Base
      # @return [Array<String>]
      def themes
        []
      end
    end
  end
end
