class ImageDocumentCreationJob < ApplicationJob
  queue_as :default

  # rubocop:disable Lint/RescueException
  # The file is a blob uploaded by the request (given by its signed id)
  def perform(document_params, signed_blob_id, user_id)
    @name = document_params[:name]
    user = User.find(user_id)
    blob = nil
    begin
      blob = ActiveStorage::Blob.find_signed!(signed_blob_id)
      @document = Document.new(document_params.merge(file: blob))
      @document.save!
      user.notifications.create!(document_import_success_params)
    rescue Exception => e
      Rails.logger.error "Exception : #{e}"
      blob.purge_later if blob && !blob.attachments.exists?
      user.notifications.create!(document_import_failed_params)
    end
  end
  # rubocop:enable Lint/RescueException

  private

    def document_import_success_params
      {
        message: :document_imported_successfully.tl,
        level: :success,
        target_url: "/backend/documents/#{@document.id}",
        interpolations: { name: @name }
      }
    end

    def document_import_failed_params
      {
        message: :document_import_failed.tl,
        level: :error,
        target_url: "/backend/documents",
        interpolations: { name: @name }
      }
    end

end
