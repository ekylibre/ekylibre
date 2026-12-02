require 'test_helper'

# The FEC error reports are built by printers taking keyword arguments
class FecErrorJobsTest < ActiveJob::TestCase
  setup do
    Ekylibre::Tenant.switch!('test')
    @user = User.find_by(email: 'admin@ekylibre.org')
    @financial_year = FinancialYear.joins(:journal_entries).distinct.first || FinancialYear.first
    # The reports are printed with the default templates
    DocumentTemplate.load_defaults(locale: 'fra')
  end

  test 'data errors are reported without failing' do
    assert_difference -> { @user.notifications.count } do
      FEC::DataErrorJob.perform_now(@financial_year, 'ba_ir_cash_accountancy', @user)
    end
    notification = @user.notifications.order(:id).last
    assert_not_equal 'error', notification.level, "The data error report must not fail: #{notification.interpolations.inspect}"
  end

  test 'the XML export is checked against its structure' do
    perform_enqueued_jobs(only: FEC::StructureErrorJob) do
      FEC::ExportJob.perform_now(@financial_year, 'ba_ir_cash_accountancy', 'year', @user, 'xml')
    end
    levels = @user.notifications.order(:id).last(2).map(&:level)
    assert_not_includes levels, 'error', "The export and its structure check must not fail: #{@user.notifications.order(:id).last(2).map(&:interpolations).inspect}"
  end
end
