require 'test_helper'

module Backend
  class MasterVariantCategoriesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      sign_in(users(:users_001))
    end

    test 'unroll lists the items, filtered or not' do
      get :unroll, xhr: true
      assert_response :success
      get :unroll, params: { q: 'a b' }, xhr: true
      assert_response :success
      get :unroll, params: { q: '"; DROP TABLE x;' }, xhr: true
      assert_response :success
      get :unroll, params: { format: :json }, xhr: true
      assert_response :success
      assert_kind_of Array, JSON.parse(response.body)
    end
  end
end
