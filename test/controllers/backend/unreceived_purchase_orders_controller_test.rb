require 'test_helper'
module Backend
  class UnreceivedPurchaseOrdersControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions class_name: 'PurchaseOrder', except: :create,
                               records: -> { [purchases(:purchase_orders_001), purchases(:purchase_orders_002)] }

    test 'index lists the opened orders to reconcile of a responsible' do
      order = purchases(:purchase_orders_001)
      order.update_columns(state: 'opened', reconciliation_state: 'to_reconcile')
      get :list, params: { responsible_id: order.responsible_id.to_i }
      assert_response :success
      assert_includes response.body, order.number if order.responsible_id
    end
  end
end
