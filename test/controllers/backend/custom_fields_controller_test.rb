require 'test_helper'
module Backend
  class CustomFieldsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions except: %i[up down sort],
                               records: -> { %w[alpha beta].map { |n| CustomField.create!(name: "Field #{n}", customized_type: 'Entity', nature: :choice) } }

    setup do
      @field = CustomField.create!(name: 'Soil type', customized_type: 'Entity', nature: :choice)
      @second = CustomField.create!(name: 'Soil depth', customized_type: 'Entity', nature: :text)
      %w[Sand Clay Loam].each { |n| @field.choices.create!(name: n, value: n.downcase) }
    end

    test 'up and down move the field in the list' do
      post :down, params: { id: @field.id, redirect: backend_custom_fields_path }
      assert_response :redirect
      assert @field.reload.position > @second.reload.position
      post :up, params: { id: @field.id, redirect: backend_custom_fields_path }
      assert_response :redirect
      assert @field.reload.position < @second.reload.position
    end

    test 'sort orders the choices by name' do
      post :sort, params: { id: @field.id }
      assert_redirected_to action: :index
      assert_equal %w[Clay Loam Sand], @field.choices.reload.map(&:name)
    end

    test 'list of choices' do
      get :list_choices, params: { id: @field.id }
      assert_response :success
      assert_includes response.body, 'Clay'
    end
  end
end
