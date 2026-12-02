require 'test_helper'

module Backend
  class YieldObservationsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    # Observations are made from the page of an activity (activity_id)
    test_restfully_all_actions records: -> { [YieldObservation.create!(activity: Activity.first, observed_at: Time.zone.now), YieldObservation.create!(activity: Activity.first, observed_at: Time.zone.now)] },
                               params: { activity_id: RawCode.new('Activity.first.id') },
                               other_attributes: %i[activity_id]
  end
end
