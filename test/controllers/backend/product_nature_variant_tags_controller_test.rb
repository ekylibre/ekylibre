require 'test_helper'

module Backend
  class ProductNatureVariantTagsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { %w[A B].map { |l| ProductNatureVariantTag.create!(name: "Tag #{l}", entity: Entity.first, variant: ProductNatureVariant.first) } },
                               other_attributes: %i[entity_id variant_id]
  end
end
