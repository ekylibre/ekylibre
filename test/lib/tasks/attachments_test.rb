require 'test_helper'

module Ekylibre
  module Tasks
    # attachments:migrate_to_active_storage copies the files stored by
    # Paperclip (private/<tenant>/attachments) into Active Storage
    class AttachmentsTest < Ekylibre::Testing::ApplicationTestCase::WithFixtures
      setup do
        ::Rake::Task.clear
        Ekylibre::Application.load_tasks
        # A private directory of its own: the one of the test tenant may keep
        # files of former runs
        @private_directory = Pathname.new(Dir.mktmpdir('private'))
        @root = @private_directory.join('attachments')
      end

      teardown do
        FileUtils.rm_rf(@private_directory)
        ENV.delete('TENANT')
      end

      test 'Paperclip files are attached once with their metadata' do
        entity = Entity.where.not(id: ActiveStorage::Attachment.where(record_type: 'Entity', name: 'picture').select(:record_id)).first
        entity.update_columns(picture_file_name: 'logo.png', picture_content_type: 'image/png')
        picture = paperclip_file(['entities', 'pictures', *format('%09d', entity.id).scan(/\d{3}/), 'original.png'], fixture_file('logo.png'))

        # Paperclip stored files named without extension as "original."
        document = Document.create!(name: 'Legacy report', key: "legacy-#{SecureRandom.hex(4)}", processable_attachment: false)
        document.update_columns(file_file_name: 'report', file_content_type: 'text/plain')
        paperclip_file(['documents', *format('%09d', document.id).scan(/\d{3}/), 'original.'], StringIO.new('Legacy content'))

        missing = Document.create!(name: 'Missing report', key: "missing-#{SecureRandom.hex(4)}", processable_attachment: false)
        missing.update_columns(file_file_name: 'missing.pdf')

        run_task
        assert entity.reload.picture.attached?
        assert_equal File.binread(picture), entity.picture.download
        assert_equal 'logo.png', entity.picture.filename.to_s
        assert_equal 'Legacy content', document.reload.file.download
        assert_not missing.reload.file.attached?

        assert_no_difference -> { ActiveStorage::Attachment.count } do
          run_task
        end
      end

      private

        def paperclip_file(parts, source)
          path = @root.join(*parts)
          FileUtils.mkdir_p(path.dirname)
          content = source.respond_to?(:read) ? source.read : File.binread(source)
          File.binwrite(path, content)
          path
        end

        def run_task
          ENV['TENANT'] = Ekylibre::Tenant.current
          task = ::Rake::Task['attachments:migrate_to_active_storage']
          task.reenable
          Ekylibre::Tenant.stub(:private_directory, @private_directory) do
            capture_io { task.invoke }
          end
        end
    end
  end
end
