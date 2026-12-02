require 'test_helper'
module Backend
  class CustomFieldChoicesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    setup do
      @field = CustomField.create!(name: 'Soil type', customized_type: 'Entity', nature: :choice)
      @sand, @clay = %w[Sand Clay].map { |n| @field.choices.create!(name: n, value: n.downcase) }
    end

    test 'unroll' do
      get :unroll, params: { q: 'cla' }, format: :json
      assert_response :success
      assert_includes response.body, 'Clay'
    end

    test 'down then up move a choice' do
      @request.env['HTTP_REFERER'] = backend_custom_field_url(@field)
      post :down, params: { id: @sand.id }
      assert_redirected_to backend_custom_field_url(@field)
      assert_equal %w[Clay Sand], @field.choices.reload.map(&:name)
      post :up, params: { id: @sand.id }
      assert_equal %w[Sand Clay], @field.choices.reload.map(&:name)
    end
  end
end
