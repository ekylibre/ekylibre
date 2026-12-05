# Libraries of lib/ set up at boot (extensions of Ruby and Rails are loaded
# by 10-extensions.rb, the other libraries are autoloaded)
require 'ekylibre'
Rails.application.deprecators[:ekylibre] = Ekylibre.deprecator

autoload :Onoma, 'onoma'

require 'open_weather_map' if Onoma[:indicators]

Ekylibre.load_integrations

# Theme addons of the plugins (written again by each Ekylibre::Extension.insert_css_file)
Ekylibre::Plugin.generate_themes_stylesheets

Map::Layer.load

Zip.write_zip64_support = true
