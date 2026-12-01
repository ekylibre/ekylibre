require 'test_helper'

module Backend
  class AnalyticSequencesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { [AnalyticSequence.create!, AnalyticSequence.create!] },
                               except: :empty_analytic_codes
  end
end
