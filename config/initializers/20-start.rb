# Libraries of lib/ extending Ruby, Rails or the application at boot
# (the other ones are autoloaded, see config/application.rb)
require 'userstamp'
require 'migration_helper'
require 'safe_string'
require 'pdf_renderer'
require 'state_machine/i18n'

require 'delay'
ActiveRecord::Base.send(:extend, Delay::Validation::ClassMethods)

require 'ekylibre'
Rails.application.deprecators[:ekylibre] = Ekylibre.deprecator
require 'clients'
require 'working_set'

autoload :Onoma, 'onoma'

# 12.in_kilogram, 12.in(:kilogram)…
require 'measure'
class ::Numeric
  Measure.units.each do |unit|
    define_method "in_#{unit}".to_sym do
      Measure.new(self, unit)
    end
  end

  def in(unit)
    Measure.new(self, unit)
  end
end

require 'open_weather_map' if Onoma[:indicators]

Ekylibre.load_integrations

# Theme addons of the plugins (written again by each Ekylibre::Extension.insert_css_file)
Ekylibre::Plugin.generate_themes_stylesheets

Map::Layer.load

Zip.write_zip64_support = true
