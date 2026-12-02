require 'test_helper'

module Backend
  class InterventionParticipationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup do
      @request.env['HTTP_REFERER'] = 'http://test.ekylibre.farm/backend'
      sign_in(users(:users_001))
    end

    test 'participations modal shows the working periods of a participation' do
      participation = InterventionParticipation.joins(:working_periods).first
      period = participation.working_periods.first
      post :participations_modal, params: { product_id: participation.product_id, intervention_id: participation.intervention_id }, xhr: true
      assert_response :success
      assert_select "input[name=working_period_hours][value='#{period.hours_gap}']"
      assert_select "input[name=working_period_minutes][value='#{period.minutes_gap}']"
    end

    test 'participations modal accepts a participation of the form' do
      participation = InterventionParticipation.first
      post :participations_modal, params: {
        existing_participation: { product_id: participation.product_id, intervention_id: participation.intervention_id }.to_json,
        intervention_started_at: Time.zone.now.iso8601, auto_calcul_mode: 'false'
      }, xhr: true
      assert_response :success
    end

    test 'participations modal of a new intervention' do
      post :participations_modal, params: { product_id: Worker.first.id, intervention_form: 'intervention[procedure_name]=sowing&intervention[actions][]=sowing' }, xhr: true
      assert_response :success
    end
  end
end
