# frozen_string_literal: true

module Ekylibre
  # Registry of what the plugins add to the application.
  #
  # Plugins are Rails engines (gems declared in Gemfile.local, Gemfile.prod or
  # CUSTOM_PLUGIN_GEMFILE). From their engine initializers they use:
  #
  # - Ekylibre::Extension.insert_css_file / insert_js_file: stylesheets added
  #   to the themes, scripts loaded after the application ones;
  # - Ekylibre::View::Addon.add: partials rendered in the toolbars, cobblers
  #   and extensions places (+extensions_tag+);
  # - Ekylibre::Navigation.tree: menus;
  # - Ekylibre::Access.load_file: rights;
  # - Ekylibre::Hook.subscribe: application events (+every_hour+…);
  # - Ekylibre::Application.instance.plugins: objects listing the themes of
  #   the plugin (see Ekylibre::Plugin::Base).
  class Plugin
    THEME_ADDONS_DIRECTORY = Rails.root.join('tmp', 'plugins', 'theme-addons')

    class << self
      # JavaScript files (asset logical paths) added by plugins, loaded after
      # the application ones (see JavascriptsHelper#javascript_tags)
      def javascripts
        @javascripts ||= []
      end

      # Stylesheets added by plugins by theme ('*': every theme)
      def stylesheets
        @stylesheets ||= {}
      end

      def add_javascript(path)
        path = path.to_s
        path += '.js' unless path.end_with?('.js')
        javascripts << path unless javascripts.include?(path)
      end

      def add_stylesheet(path, themes: '*')
        Array(themes).each do |theme|
          files = stylesheets[theme.to_s] ||= []
          files << path.to_s unless files.include?(path.to_s)
        end
        generate_themes_stylesheets
      end

      # Writes tmp/plugins/theme-addons/themes/<theme>/plugins.scss, imported
      # by the theme (Dart Sass load path, see config/initializers/dartsass.rb)
      def generate_themes_stylesheets
        Ekylibre.themes.each do |theme|
          stylesheet = +"// This files contains #{theme} theme addons from plugins\n\n"
          stylesheets.each do |name, files|
            next unless name == '*' || name == theme.to_s

            files.each { |file| stylesheet << "@import \"#{file}\";\n" }
          end
          file = THEME_ADDONS_DIRECTORY.join('themes', theme.to_s, 'plugins.scss')
          FileUtils.mkdir_p file.dirname
          File.write(file, stylesheet)
        end
      end

      # Names of the gems declared outside the main Gemfile (plugins and
      # their dependencies)
      def gems
        Bundler.definition.dependencies
               .reject { |dependency| File.basename(dependency.gemfile.to_s) == 'Gemfile' }
               .select { |dependency| Gem.loaded_specs.key?(dependency.name) }
               .map(&:name)
      rescue StandardError
        []
      end

      def any?
        gems.any?
      end
    end
  end
end
