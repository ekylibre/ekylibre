require 'test_helper'

module Backend
  class ProjectsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { %w[A B].map { |l| Project.create!(name: "Project #{l}", nature: :direct_earning, closed: false) } }
  end
end
