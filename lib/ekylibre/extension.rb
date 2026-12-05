# frozen_string_literal: true

module Ekylibre
  # Assets of the plugins (Rails engines), see Ekylibre::Plugin
  class Extension
    class << self
      # Adds a stylesheet of a plugin to the theme addons, for every theme or
      # the given ones. Can be called at any time of the boot (engine
      # initializer, after_initialize): the addons file of each theme is
      # written again.
      def insert_css_file(path, themes: '*')
        Ekylibre::Plugin.add_stylesheet(path, themes: themes)
      end

      # Adds the js file to the scripts loaded after the application ones
      def insert_js_file(path)
        Ekylibre::Plugin.add_javascript(path)
      end
    end
  end
end
