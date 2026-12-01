require 'test_helper'

module Api
  module V1
    module Lexicon
      class RegisteredPhytosanitaryProductsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
        connect_with_token

        test 'index gives every item, paginated or not' do
          get :index, params: {}
          assert_response :ok
          assert_equal RegisteredPhytosanitaryProduct.count, JSON.parse(response.body)['data'].count

          get :index, params: { paginate: true, per_page: 2, page: 1 }
          assert_response :ok
          json = JSON.parse(response.body)
          assert_operator json['data'].count, :<=, 2
        end

        test 'create gives the removed and the changed items' do
          item = RegisteredPhytosanitaryProduct.first
          post :create, params: { data: [{ id: item.id.to_s, record_checksum: item.record_checksum }, { id: '987654321', record_checksum: 1 }] }
          assert_response :ok
          ids = JSON.parse(response.body)['data'].map { |element| element['id'].to_s }
          assert_includes ids, '987654321'
          assert_not_includes ids, item.id.to_s
        end
      end
    end
  end
end
