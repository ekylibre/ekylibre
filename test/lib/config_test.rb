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

  test 'local paths of attachments are links to absolute paths made once' do
    blob = ActiveStorage::Blob.create_and_upload!(io: StringIO.new('a;b'), filename: 'sheet.ods')
    paths = Array.new(4) { Thread.new { blob.local_path } }.map(&:value)
    assert_equal 1, paths.uniq.size
    link = paths.first
    assert File.symlink?(link)
    assert Pathname.new(File.readlink(link)).absolute?, 'The link target must be absolute'
    assert_equal 'a;b', File.read(blob.local_path)
    assert_empty Dir.glob("#{link}.*.tmp"), 'No temporary link must be left'
    blob.purge
    assert_not File.symlink?(link), 'The link must be removed with the file'
  ensure
    blob&.purge if blob&.persisted?
  end
end
