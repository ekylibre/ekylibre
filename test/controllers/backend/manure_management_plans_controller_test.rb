require 'test_helper'

module Backend
  class ManureManagementPlansControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { %w[A B].map { |l| ManureManagementPlan.create!(name: "Plan #{l}", campaign: Campaign.first, recommender: Entity.first, opened_at: Time.zone.now, default_computation_method: 'external', locked: false, selected: false) } }
  end
end
