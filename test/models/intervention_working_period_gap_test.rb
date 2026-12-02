require 'test_helper'

class InterventionWorkingPeriodGapTest < Ekylibre::Testing::ApplicationTestCase
  test 'gaps are given in hours and minutes' do
    started_at = Time.zone.local(2024, 3, 1, 8, 0)
    period = InterventionWorkingPeriod.new(started_at: started_at, stopped_at: started_at + 2.days + 3.hours + 25.minutes)
    assert_equal 51, period.hours_gap
    assert_equal 25, period.minutes_gap
  end
end
