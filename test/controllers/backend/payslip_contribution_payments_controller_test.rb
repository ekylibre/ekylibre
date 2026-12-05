require 'test_helper'

module Backend
  class PayslipContributionPaymentsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> {
      paid_at = Time.zone.local(2019, 12, 1)
      mode = OutgoingPaymentMode.first
      %w[10 20].map { |amount| PayslipContributionPayment.create!(amount: amount, currency: 'EUR', mode: mode, cash: mode.cash, payee: Entity.first, responsible: User.first, to_bank_at: paid_at, paid_at: paid_at) }
    }
  end
end
