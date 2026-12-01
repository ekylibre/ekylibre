# Load all libs contained in lib/
require 'userstamp'
require 'migration_helper'

# Data types and core ext
require 'delay'
ActiveRecord::Base.send(:extend, Delay::Validation::ClassMethods)

require 'safe_string'

# ActionIntegration

# ActiveThing

# App-specific libs
require 'ekylibre'
Rails.application.deprecators[:ekylibre] = Ekylibre.deprecator
require 'clients'

require 'working_set'

# XML definitions
autoload :Onoma,     'onoma'
# autoload :Procedo,   'procedo'
# require 'nomen'
# require 'aggeratio'
# require 'procedo'

# Measure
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

# autoload :Calculus, 'calculus'

# Other things...
require 'reporting'
require 'state_machine/i18n'

require 'open_weather_map' if Onoma[:indicators]


Ekylibre.load_integrations

# Theme addons of the plugins (written again by each Ekylibre::Extension.insert_css_file)
Ekylibre::Plugin.generate_themes_stylesheets


# Map and co
Map::Layer.load

Zip.write_zip64_support = true
