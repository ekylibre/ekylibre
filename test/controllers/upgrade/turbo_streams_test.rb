require 'test_helper'

module Upgrade
  # Remote requests answer Turbo Streams (rendered by lib/http and lib/ujs)
  # instead of JavaScript evaluated by the browser
  module TurboStreamAssertions
    def assert_turbo_stream(*actions)
      assert_response :success
      assert_equal 'text/vnd.turbo-stream.html', response.media_type
      streams = Nokogiri::HTML.fragment(response.body).css('turbo-stream')
      assert streams.any?, 'The response must contain Turbo Streams'
      actions.each do |action|
        assert streams.any? { |stream| stream['action'] == action.to_s }, "A #{action} stream is expected: #{streams.map { |s| s['action'] }.inspect}"
      end
    end
  end

  class InterventionsTurboStreamsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include TurboStreamAssertions
    tests Backend::InterventionsController

    setup do
      sign_in(users(:users_001))
    end

    test 'taskboard pages are streamed' do
      get :change_page, params: { interventions_taskboard: { page: 1, period_interval: 'year', period: '2016-01-01' } }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end

    test 'the comparison with the request is streamed in a modal' do
      request = create(:intervention, :request)
      intervention = create(:intervention)
      intervention.update_column(:request_intervention_id, request.id)
      get :compare_realised_with_planned, params: { intervention_id: intervention.id }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end
  end

  class AccountsTurboStreamsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include TurboStreamAssertions
    tests Backend::AccountsController

    setup do
      sign_in(users(:users_001))
    end

    test 'reconcilable items are streamed' do
      account = Account.joins(:journal_entry_items).first
      get :reconciliable_list, params: { id: account.id, masked: 'false', period: 'all' }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end

    test 'accounts of the chart filtered by number are streamed' do
      get :filter_select_collection, params: { filter_value: '401' }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end
  end

  class JournalsTurboStreamsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include TurboStreamAssertions
    tests Backend::DraftJournalsController

    setup do
      sign_in(users(:users_001))
    end

    test 'draft entries are streamed' do
      get :list, params: { from: '2000-01-01', to: '2030-12-31' }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end

    test 'the confirmation modal is streamed and shown' do
      Preference.set!(:fec_compliance, true, :boolean) if Preference.respond_to?(:set!)
      JournalEntry.stub(:fec_compliance_preference, true) do
        get :confirmation_modal, params: { from: '2000-01-01', to: '2030-12-31' }, format: :turbo_stream, xhr: true
      end
      assert_turbo_stream :show_modal
    end
  end

  class InvalidEntriesTurboStreamsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include TurboStreamAssertions
    tests Backend::InvalidJournalEntriesController

    setup do
      sign_in(users(:users_001))
    end

    test 'invalid entries are streamed' do
      get :list, params: { page: 1 }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end
  end

  class BankStatementItemsTurboStreamsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include TurboStreamAssertions
    tests Backend::BankStatementItemsController

    setup do
      sign_in(users(:users_001))
    end

    test 'new items are streamed, invalid ones give the errors' do
      statement = BankStatement.first
      on = statement.started_on + 1
      post :create, params: { bank_statement_item: { bank_statement_id: statement.id, initiator_id: 'new-line', name: 'Fees', debit: 12, transfered_on: on } }, format: :turbo_stream, xhr: true
      assert_turbo_stream

      post :create, params: { bank_statement_item: { bank_statement_id: statement.id, initiator_id: 'new-line', name: '' } }, format: :turbo_stream, xhr: true
      assert_turbo_stream
    end
  end
end
