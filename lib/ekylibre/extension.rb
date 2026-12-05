module Ekylibre
  class Extension
    class << self
      # Insert the css file to the plugins.scss tmp file.
      # The plugins.scss file is inserted to all.scss.
      # Adds a stylesheet of a gem plugin (engine) to the theme addons, for
      # every theme or the given ones. Can be called at any time of the boot
      # (engine initializer, after_initialize): the addons file of each theme
      # is written again with the stylesheets of the Plugfile plugins and of
      # every extension registered so far.
      def insert_css_file(extension_name, themes: '*')
        Array(themes).each do |theme|
          stylesheets = Ekylibre::Plugin.extension_stylesheets[theme.to_s] ||= []
          stylesheets << extension_name.to_s unless stylesheets.include?(extension_name.to_s)
        end
        Ekylibre::Plugin.generate_themes_stylesheets
      end

      # Adds the js file to the scripts loaded after the application ones
      def insert_js_file(extension_name)
        path = extension_name.to_s
        path += '.js' unless path.end_with?('.js')
        Ekylibre::Plugin.javascripts << path unless Ekylibre::Plugin.javascripts.include?(path)
      end

      private

        def write_asset_tmp_file(folder, file_path, file_content)
          base_dir = Rails.root.join('tmp', 'plugins', folder)
          Rails.application.config.assets.paths << base_dir.to_s

          file = base_dir.join(file_path)

          FileUtils.mkdir_p file.dirname
          File.write(file, file_content)
        end
    end
  end
end
