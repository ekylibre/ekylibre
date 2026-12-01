# frozen_string_literal: true

Rails.application.config.active_storage.variant_processor = :mini_magick
# Variants are recorded (ActiveStorage::VariantRecord) so they are processed once
Rails.application.config.active_storage.track_variants = true
# Attaching a file does not touch the record: records use optimistic locking
Rails.application.config.active_storage.touch_attachment_records = false

ActiveSupport.on_load(:active_storage_blob) do
  # Blob keys are prefixed by the tenant ("<tenant>/<token>"): files of a
  # tenant are grouped by storage services and a key cannot be mistaken for
  # another tenant's one. Variants and previews are blobs too.
  def key
    self[:key] ||= [
      Ekylibre::Tenant.current.presence || 'public',
      self.class.generate_unique_secure_token(length: ActiveStorage::Blob::MINIMUM_TOKEN_LENGTH)
    ].join('/')
  end

  # Blob ids restart in every tenant schema: signed ids (blob URLs, direct
  # uploads, attaching a signed id) include the tenant in their purpose so a
  # signed id of a tenant does not designate a blob of another one
  def self.combine_signed_id_purposes(purpose)
    "#{purpose}/#{Ekylibre::Tenant.current.presence || 'public'}"
  end

  # Path of the blob content on the local file system, ending with the
  # extension of its filename (readers like Roo choose the format from it): a
  # link to the stored file with a disk service (stored files have no
  # extension), a temporary copy otherwise (kept while the blob is in memory)
  def local_path
    if service.respond_to?(:path_for)
      stored = File.expand_path(service.path_for(key), Rails.root)
      extension = filename.extension_with_delimiter
      return stored if extension.blank? || stored.end_with?(extension)

      link = local_link_path(extension)
      ensure_local_link(stored, link) unless File.symlink?(link) && File.readlink(link) == stored
      return link
    end

    @local_copy ||= Tempfile.new(['blob', filename.extension_with_delimiter], binmode: true).tap do |file|
      download { |chunk| file.write(chunk) }
      file.flush
    end
    @local_copy.path
  end

  # The link of the local path goes with the stored file (prepended:
  # ActiveStorage::Blob#delete is defined in the class itself)
  prepend(Module.new do
    def delete
      super
      extension = filename.extension_with_delimiter
      FileUtils.rm_f(send(:local_link_path, extension)) if extension.present?
    end
  end)

  private

    def local_link_path(extension)
      Rails.root.join('tmp', 'blobs', "#{key}#{extension}").to_s
    end

    # The link is made under a unique name then renamed over the final one:
    # concurrent first accesses (threads, jobs) cannot fail nor see a
    # missing link
    def ensure_local_link(stored, link)
      FileUtils.mkdir_p(File.dirname(link))
      temporary = "#{link}.#{SecureRandom.hex(8)}.tmp"
      File.symlink(stored, temporary)
      File.rename(temporary, link)
    ensure
      FileUtils.rm_f(temporary) if temporary && File.symlink?(temporary)
    end
end
