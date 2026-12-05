require 'test_helper'

module Backend
  # Images and big files are uploaded as blobs and documents are made in
  # background
  class DocumentsUploadTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    include ActiveJob::TestHelper
    tests Backend::DocumentsController

    setup do
      sign_in(users(:users_001))
    end

    test 'images are uploaded then made into documents in background' do
      upload = fixture_file_upload(Rails.root.join('test', 'fixture-files', 'logo.png'), 'image/png')
      assert_difference -> { ActiveStorage::Blob.count } do
        assert_enqueued_with(job: ImageDocumentCreationJob) do
          post :create, params: { document: { name: 'Logo', file: upload } }
        end
      end
      assert_redirected_to backend_documents_path
      signed_id = enqueued_jobs.last['arguments'].second
      assert_equal ActiveStorage::Blob.order(:id).last, ActiveStorage::Blob.find_signed(signed_id)
    end
  end
end
