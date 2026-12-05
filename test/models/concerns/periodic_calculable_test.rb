require 'test_helper'

class PeriodicCalculableTest < Ekylibre::Testing::ApplicationTestCase::WithFixtures
  test 'sums of periods join the table of their date' do
    sums = SaleItem.sums_of_periods.to_a
    assert sums.any?
    assert_equal SaleItem.joins(:sale).sum(:pretax_amount).to_d, sums.sum { |pair| pair.sum.to_d }
    assert PurchaseItem.sums_of_periods.to_a.any?
  end

  test 'sums of periods follow the scopes joining the same table' do
    year = FinancialYear.order(:started_on).last
    items = SaleItem.between(year.started_on.to_time, year.stopped_on.end_of_day)
    SaleNature.find_each do |nature|
      assert_nothing_raised { items.of_sale_nature(nature).reorder('sales.invoiced_at').sums_of_periods.to_a }
    end
  end
end
