require 'test_helper'

module Backend
  class SaleContractsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions destroy: { fixture: :first }
  end
end
