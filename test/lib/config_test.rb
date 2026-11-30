require 'test_helper'

class ConfigTest < Ekylibre::Testing::ApplicationTestCase::WithFixtures
  test 'attachments are stored by tenant' do
    tenant = Ekylibre::Tenant.current
    assert_equal 'test', tenant
    blob = ActiveStorage::Blob.new(filename: 'test.txt', byte_size: 0, checksum: 'x')
    assert blob.key.start_with?("#{tenant}/"), "Blob key must be prefixed by the tenant: #{blob.key}"
  end

  test 'local paths of attachments keep the file extension' do
    blob = ActiveStorage::Blob.create_and_upload!(io: StringIO.new('a;b'), filename: 'sheet.ods')
    path = blob.local_path
    assert path.end_with?('.ods'), "The local path must keep the extension: #{path}"
    assert_equal 'a;b', File.read(path)
  ensure
    blob&.purge
  end
end
