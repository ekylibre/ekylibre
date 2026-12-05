require 'test_helper'
module Backend
  module Purchases
    class ReconciliationStatesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup_sign_in

      setup do
        @purchase = create(:purchase_invoice)
      end

      # Unless accepted, the state is computed again from the receptions on
      # save: the invoice without reception stays to reconcile
      { put_reconcile_state: 'to_reconcile', put_to_reconcile_state: 'to_reconcile', put_accepted_state: 'accepted' }.each do |action, state|
        test "#{action} sets the reconciliation state" do
          get action, params: { id: @purchase.id }
          assert_response :success
          assert_equal state, @purchase.reload.reconciliation_state.to_s
          assert_equal @purchase.id, JSON.parse(response.body)['id']
        end
      end
    end
  end
end
