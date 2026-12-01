require 'test_helper'

module Backend
  class IssueNaturesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { %w[A B].map { |l| IssueNature.create!(category: 'disease', label: "Issue #{l}", nature: 'accident') } }
  end
end
