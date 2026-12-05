require 'test_helper'
module Api
  module V1
    class PlantCountingsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      connect_with_token

      test 'create records a counting with its items' do
        plant = Plant.first || create(:corn_plant)
        abacus_item = plant_density_abacus_items(:plant_density_abacus_items_001)
        post :create, params: { comment: 'Counted on the field',
                                plant_id: plant.id,
                                plant_density_abacus_item_id: abacus_item.id,
                                average_value: 17,
                                nature: 'sowing',
                                read_at: Time.zone.now.iso8601,
                                items_attributes: [{ value: 15 }, { value: 20 }, { value: 16 }] }
        assert_response :created, response.body
        counting = PlantCounting.find(JSON.parse(response.body)['id'])
        assert_equal 3, counting.items.count
        assert_equal @admin_user.id, counting.creator_id
      end

      test 'create with invalid data gives the errors' do
        post :create, params: { comment: 'Nothing' }
        assert_response :unprocessable_entity
      end
    end
  end
end
