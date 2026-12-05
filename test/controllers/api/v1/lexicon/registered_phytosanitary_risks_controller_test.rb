require 'test_helper'

module Api
  module V1
    module Lexicon
      class RegisteredPhytosanitaryRisksControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
        connect_with_token

        test 'index gives every item, paginated or not' do
          get :index, params: {}
          assert_response :ok
          assert_equal RegisteredPhytosanitaryRisk.count, JSON.parse(response.body)['data'].count

          get :index, params: { paginate: true, per_page: 2, page: 1 }
          assert_response :ok
          json = JSON.parse(response.body)
          assert_operator json['data'].count, :<=, 2
        end

        # The synchronization (create) of risks needs an id column the risks
        # do not have (composite key product_id, risk_code): not tested
      end
    end
  end
end
