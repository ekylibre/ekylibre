require 'test_helper'

module Backend
  class WorkerGroupsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions destroy: { fixture: :first }, except: %i[duplicate unroll_list]
  end
end
