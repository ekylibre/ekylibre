require 'test_helper'

module Backend
  class ProductReadingsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { product = Product.first; %w[1 2].map { |n| ProductReading.create!(product: product, indicator_name: :net_mass, measure_value_value: n.to_i, measure_value_unit: :kilogram, read_at: Time.zone.now) } }, new: { params: { product_id: RawCode.new('Product.first.id'), indicator_name: 'net_mass' } }
  end
end
