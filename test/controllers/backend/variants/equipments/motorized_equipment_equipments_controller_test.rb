require 'test_helper'

module Backend
  module Variants
    module Equipments
      class MotorizedEquipmentEquipmentsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
        setup do
          @request.env['HTTP_REFERER'] = 'http://test.ekylibre.farm/backend'
          sign_in(users(:users_001))
        end

        test 'index, list, pick and import from the lexicon' do
          assert_lexicon_import(::Variants::Equipments::MotorizedEquipmentEquipment)
        end

        test 'show and new' do
          get :new
          assert_response :success
          ::Variants::Equipments::MotorizedEquipmentEquipment.limit(2).each do |variant|
            get :show, params: { id: variant.id }
            assert_response :success
          end
        end
      end
    end
  end
end
