require 'test_helper'

module Ekylibre
  module Utils
    class DateSoftParseTest < Ekylibre::Testing::ApplicationTestCase
      using Ekylibre::Utils::DateSoftParse

      test 'parses dates and gives nil for invalid or missing values' do
        assert_equal DateTime.new(2025, 6, 1, 10), DateTime.soft_parse('2025-06-01T10:00')
        assert_equal Date.new(2025, 6, 1), Date.soft_parse('2025-06-01')
        assert_nil DateTime.soft_parse('not a date')
        assert_nil DateTime.soft_parse(nil)
        assert_nil Date.soft_parse(nil)
      end
    end
  end
end
