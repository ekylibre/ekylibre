require 'test_helper'

module Backend
  class ReferenceUnitsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    # Units of the lexicon (with a reference name) are protected: the actions
    # are played on units of the farm
    test_restfully_all_actions records: -> { %w[A B].map { |l| ReferenceUnit.create!(name: "Basket #{l}", base_unit: Unit.find_by(reference_name: 'kilogram'), coefficient: 3) } },
                               other_attributes: %i[base_unit_id],
                               except: %i[conditioning_data unroll_filters_by_catalog_items unroll_filters_by_dimensions]

    test 'units of the lexicon are not updated' do
      unit = Unit.find_by(reference_name: 'kilogram')
      patch :update, params: { id: unit.id, reference_unit: { coefficient: 2 } }
      assert_equal 1, unit.reload.coefficient
    end
  end
end
