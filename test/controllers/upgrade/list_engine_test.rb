require 'test_helper'

module Upgrade
  # The in-app list engine (lib/active_list, replacing the active_list gem):
  # sorting, pagination, exports and background exports
  class ListEngineTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    tests Backend::EntitiesController

    setup do
      @user = users(:users_001)
      sign_in(@user)
    end

    test 'lists are sorted by the chosen column and direction' do
      %w[asc desc].each do |dir|
        get :list, params: { sort: 'last_name', dir: dir, per_page: 100 }, xhr: true
        assert_response :success
        ids = Nokogiri::HTML(response.body).css('tbody tr[id]').map { |tr| tr['id'][/\d+/].to_i }
        assert ids.size > 1
        names = Entity.where(id: ids).index_by(&:id).values_at(*ids).map(&:last_name)
        expected = Entity.where(id: ids).reorder(Arel.sql("last_name #{dir.upcase} NULLS #{dir == 'asc' ? 'FIRST' : 'LAST'}")).pluck(:last_name)
        assert_equal expected, names, "Entities must be sorted by last name (#{dir})"
      end
    end

    test 'unknown sort columns and directions fall back to the default order' do
      get :list, params: { sort: 'id; DROP TABLE entities', dir: 'sideways' }, xhr: true
      assert_response :success
      assert Entity.any?
    end

    test 'lists are paginated' do
      get :list, params: { per_page: 2, page: 2 }, xhr: true
      assert_response :success
      assert_equal 2, Nokogiri::HTML(response.body).css('tbody tr[id]').size

      get :list, params: { per_page: 2, page: 100_000 }, xhr: true
      assert_response :success, 'A page after the last one gives the last page'
    end

    test 'lists are exported as CSV and ODS' do
      entity = Entity.order(:last_name).first
      get :list, params: { format: :csv }
      assert_response :success
      assert_equal 'text/csv', response.media_type
      assert_includes response.body, entity.last_name

      get :list, params: { format: :ods }
      assert_response :success
      Zip::InputStream.open(StringIO.new(response.body)) do |zip|
        names = []
        while (entry = zip.get_next_entry)
          names << entry.name
        end
        assert_includes names, 'content.xml'
      end
    end
  end

  # Lists exported in background (export_class: ListExportJob) are rebuilt
  # from their definition and saved as documents
  class ListExportJobTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include ActiveJob::TestHelper
    tests Backend::JournalEntryItemsController

    setup do
      @user = users(:users_001)
      sign_in(@user)
    end

    test 'background exports are enqueued then made into documents' do
      assert_enqueued_with(job: ListExportJob) do
        get :list, params: { format: :csv }
      end
      assert_response :redirect

      assert_difference -> { Document.count } do
        ListExportJob.perform_now(user: @user, controller: 'Backend::JournalEntryItemsController', list: 'journal_entry_items',
                                  params: {}, file_name: 'Items', format: 'csv', file_extension: 'csv')
      end
      document = Document.order(:id).last
      assert document.file.attached?
      assert_equal 'success', @user.notifications.order(:id).last.level
    end

    test 'background exports refuse unknown controllers' do
      ListExportJob.perform_now(user: @user, controller: 'Kernel', list: 'x', params: {}, file_name: 'X', format: 'csv', file_extension: 'csv')
      assert_equal 'error', @user.notifications.order(:id).last.level
    end
  end
end
