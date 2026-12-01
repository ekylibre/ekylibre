require 'test_helper'

module Backend
  class WorkerTimeLogsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    test_restfully_all_actions destroy: { fixture: :first }

    test 'index gives a month by xhr and lists by period and worker' do
      get :index, params: { started_on: '2019-11-01' }, xhr: true
      assert_response :success
      log = WorkerTimeLog.first
      get :list, params: { period: 'interval', started_on: '2010-01-01', stopped_on: '2030-01-01', worker_id: log.worker_id }
      assert_response :success
    end
  end
end
