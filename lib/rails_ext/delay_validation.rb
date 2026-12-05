# validates_delay_format_of (see lib/delay.rb)
ActiveRecord::Base.send(:extend, Delay::Validation::ClassMethods)
