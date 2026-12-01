require 'test_helper'

module Backend
  class AffairNaturesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { [AffairNature.create!(name: 'Nature A'), AffairNature.create!(name: 'Nature B')] }
  end
end
