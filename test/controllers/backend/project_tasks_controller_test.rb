require 'test_helper'

module Backend
  class ProjectTasksControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions records: -> { project = Project.create!(name: 'Project', nature: :direct_earning, closed: false); %w[A B].map { |l| ProjectTask.create!(name: "Task #{l}", project: project) } }
  end
end
