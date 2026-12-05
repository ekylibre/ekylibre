require 'test_helper'
module Backend
  class FinancialYearArchivesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    setup do
      @private_directory = Pathname.new(Dir.mktmpdir('private'))
      @directory = @private_directory.join('attachments', 'documents', 'financial_year_closures', '42')
      FileUtils.mkdir_p(@directory)
      File.write(@directory.join('42_prior_to_closure.zip'), 'archive')
      File.write(@directory.join('42_prior_to_closure.asc'), 'signature')
      File.write(@directory.join('42_post_closure.zip'), 'other archive')
    end

    teardown do
      FileUtils.rm_rf(@private_directory)
    end

    test 'create zips the archive with its signature' do
      Ekylibre::Tenant.stub(:private_directory, @private_directory) do
        post :create, params: { id: 42, timing: 'prior_to_closure' }
      end
      assert_response :success
      assert_equal 'application/zip', response.media_type
      assert_includes response.headers['Content-Disposition'], '42_prior_to_closure_unsigned.zip'
      names = Zip::File.open_buffer(StringIO.new(response.body)).entries.map(&:name)
      assert_equal %w[42_prior_to_closure.asc 42_prior_to_closure.zip], names.sort
    end
  end
end
