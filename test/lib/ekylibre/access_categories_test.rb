require 'test_helper'

module Ekylibre
  # Every access right resource is shown in a category of the role and user
  # forms (db/nomenclatures/right_categories.yml)
  class AccessCategoriesTest < Ekylibre::Testing::ApplicationTestCase
    test 'every resource has a category' do
      missing = Ekylibre::Access.resources.keys.map(&:to_sym).reject { |resource| Ekylibre::Access.category(resource) }
      assert_empty missing, "Resources without category in #{Ekylibre::Access::CATEGORIES_RIGHT_NAMES_FILE}"
    end
  end
end
