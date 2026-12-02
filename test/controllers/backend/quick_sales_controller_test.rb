require 'test_helper'
module Backend
  # Sales and their payments made from bank statement items
  class QuickSalesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      sign_in users(:users_001)
      @nature = create(:sale_nature)
      @mode = create(:incoming_payment_mode)
      @client = create(:entity, :client)
      @tax = create(:tax)
      @variant = create(:sale_variant)
      # Operations dated in an opened financial year
      @date = FinancialYear.where(state: 'opened').order(:started_on).first.started_on + 10
      statement = BankStatement.create!(currency: 'EUR', number: 'Quick sales statement', cash: @mode.cash,
                                        started_on: @date - 5, stopped_on: @date + 5)
      @items = [42, 1337].map do |credit|
        BankStatementItem.create!(name: "Transfer #{credit}", bank_statement: statement, transfered_on: @date, credit: credit)
      end
    end

    test 'new needs a nature' do
      get :new
      assert_response :bad_request
    end

    test 'new prefills the payment with the bank statement items' do
      get :new, params: { nature_id: @nature.id, bank_statement_item_ids: @items.map(&:id), affair: { third_id: @client.id } }
      assert_response :success
      assert_equal 1379, assigns(:amount)
      assert_equal @client, assigns(:affair).third
    end

    test 'create makes a sale and its payment in one affair' do
      assert_difference ['Sale.count', 'IncomingPayment.count'], 1 do
        post :create, params: create_params
        assert_response :redirect, -> { [assigns(:trade)&.errors&.full_messages, assigns(:payment)&.errors&.full_messages, flash[:notifications]].inspect }
      end
      sale = Sale.order(:id).last
      payment = IncomingPayment.order(:id).last
      assert_equal @client, sale.client
      assert_equal sale.affair, payment.affair
      assert_equal 1379, payment.amount
    end

    test 'create with an invalid sale renders the form again' do
      params = create_params
      params[:trade][:items_attributes] = {}
      assert_no_difference 'Sale.count' do
        post :create, params: params
      end
      assert_response :success
    end

    private

      def create_params
        unit = @variant.guess_conditioning[:unit]
        {
          'mode-trade': 'new',
          'mode-payment': 'new',
          affair: { third_id: @client.id },
          trade: {
            invoiced_at: @date,
            nature_id: @nature.id,
            items_attributes: { '0' => { variant_id: @variant.id, conditioning_unit_id: unit.id, conditioning_quantity: 10,
                                         tax_id: @tax.id, reduction_percentage: 0, unit_pretax_amount: 100, amount: 1379 } }
          },
          payment: { mode_id: @mode.id, amount: 1379, bank_statement_item_ids: @items.map(&:id).join(' ') }
        }
      end
  end
end
