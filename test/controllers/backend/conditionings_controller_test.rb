require 'test_helper'

module Backend
  class ConditioningsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { unit = Unit.find_by(type: 'ReferenceUnit'); %w[A B].map { |l| Conditioning.create!(name: "Bag #{l}", base_unit: unit, coefficient: 25) } }, except: %i[conditioning_data unroll unroll_filters_by_catalog_items unroll_filters_by_dimensions new_on_the_go create_on_the_go]

    test 'new_on_the_go renders the dialog form' do
      unit = Unit.find_by(type: 'ReferenceUnit')
      get :new_on_the_go, params: { base_unit_id: unit.id, variant_id: ProductNatureVariant.first.id }, xhr: true
      assert_response :success
      assert_select 'form'
    end

    test 'create_on_the_go links an existing unit or creates a conditioning' do
      unit = Unit.find_by(type: 'ReferenceUnit')
      post :create_on_the_go, params: { association_mode: 'existing', unit_id: unit.id }, xhr: true
      assert_response :success
      assert_equal unit.id.to_s, response.headers['X-Saved-Record-Id']

      assert_difference('Conditioning.count') do
        post :create_on_the_go, params: { association_mode: 'new', conditioning: { name: 'Big bag', base_unit_id: unit.id, coefficient: 500 } }, xhr: true
      end
      assert_equal 'success', response.headers['X-Return-Code']

      post :create_on_the_go, params: { association_mode: 'new', conditioning: { name: '' } }, xhr: true
      assert_response :success
      assert_nil response.headers['X-Return-Code']
    end
  end
end
