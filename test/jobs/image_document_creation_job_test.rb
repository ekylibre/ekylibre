require 'test_helper'

# Big or image documents are created in background from a blob uploaded by
# the request (the uploaded file is removed at the end of the request)
class ImageDocumentCreationJobTest < ActiveJob::TestCase
  setup do
    Ekylibre::Tenant.switch!('test')
    @user = User.find_by(email: 'admin@ekylibre.org')
  end

  test 'the document is made from the uploaded blob' do
    blob = ActiveStorage::Blob.create_and_upload!(io: File.open(Rails.root.join('test', 'fixture-files', 'logo.png')), filename: 'scan.png', content_type: 'image/png')
    assert_difference -> { Document.count } do
      ImageDocumentCreationJob.perform_now({ 'name' => 'Scan' }.with_indifferent_access, blob.signed_id, @user.id)
    end
    document = Document.order(:id).last
    assert_equal 'Scan', document.name
    assert_equal blob, document.file.blob
    assert_equal 'success', @user.notifications.order(:id).last.level
  end

  test 'a refused blob is purged and the failure notified' do
    blob = ActiveStorage::Blob.create_and_upload!(io: StringIO.new('x'), filename: 'clip.mp4', content_type: 'video/mp4')
    assert_no_difference -> { Document.count } do
      perform_enqueued_jobs(only: ActiveStorage::PurgeJob) do
        ImageDocumentCreationJob.perform_now({ 'name' => '' }.with_indifferent_access, blob.signed_id, @user.id)
      end
    end
    assert_equal 'error', @user.notifications.order(:id).last.level
    assert_not ActiveStorage::Blob.exists?(blob.id)
  end
end
