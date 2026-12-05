require 'test_helper'

module Ekylibre
  class TenantTest < Ekylibre::Testing::ApplicationTestCase::WithFixtures
    def test_tenant_creation
      Ekylibre::Tenant.create('foobar')
      assert Ekylibre::Tenant.exist?('foobar')
      Ekylibre::Tenant.switch!('foobar')
      assert_equal 'foobar', Ekylibre::Tenant.current
      Ekylibre::Tenant.create('foobarbaz')
      Ekylibre::Tenant.switch('foobarbaz') do
        assert_equal 'foobarbaz', Ekylibre::Tenant.current
      end
      assert_equal 'foobar', Ekylibre::Tenant.current
      Ekylibre::Tenant.drop('foobarbaz')
      Ekylibre::Tenant.drop('foobar')
      Ekylibre::Tenant.switch!('test')
      assert_not Ekylibre::Tenant.exist?('foobar')
      assert_not Ekylibre::Tenant.exist?('foobarbaz')
    end

    def test_reserved_names
      assert_raises(Ekylibre::TenantError) { Ekylibre::Tenant.create('storage') }
      assert_not Ekylibre::Tenant.exist?('storage')
    end

    def test_attachments_follow_the_tenant
      Ekylibre::Tenant.create('foobar')
      blob = Ekylibre::Tenant.switch('foobar') do
        ActiveStorage::Blob.create_and_upload!(io: StringIO.new('content'), filename: 'note.txt')
      end
      assert blob.key.start_with?('foobar/')
      assert Ekylibre::Tenant.storage_directory('foobar').exist?

      Ekylibre::Tenant.rename('foobar', 'foobaz')
      Ekylibre::Tenant.switch('foobaz') do
        renamed = ActiveStorage::Blob.find(blob.id)
        assert renamed.key.start_with?('foobaz/'), "Key must follow the tenant: #{renamed.key}"
        assert_equal 'content', renamed.download
      end
      assert_not Ekylibre::Tenant.storage_directory('foobar').exist?

      Ekylibre::Tenant.drop('foobaz')
      assert_not Ekylibre::Tenant.storage_directory('foobaz').exist?, 'Attachments must be dropped with the tenant'
    ensure
      Ekylibre::Tenant.drop('foobar') if Ekylibre::Tenant.exist?('foobar')
      Ekylibre::Tenant.drop('foobaz') if Ekylibre::Tenant.exist?('foobaz')
      Ekylibre::Tenant.switch!('test')
    end

    def test_backup_v3
      # We use public schema because outside dump is not possible outside
      # of a transaction. So we backup an existing schema
      name = 'public'

      # Dump
      Ekylibre::Tenant.send(:dump_v3, name)
      file = Rails.root.join('tmp', 'archives', "#{name}.zip")
      path = Rails.root.join('tmp', "test-#{name}-unzipped")
      FileUtils.rm_rf path.to_s
      FileUtils.mkdir_p path.to_s
      # Open zip and check manifest.yml
      Zip::File.open(file.to_s) do |zile|
        zile.each do |entry|
          entry.extract(destination_directory: path.to_s, create_parent_directories: true)
        end
      end
      infos = YAML.safe_load_file(path.join('manifest.yml'), permitted_classes: [Date, Time, Symbol, ActiveSupport::TimeWithZone, ActiveSupport::TimeZone], aliases: true)
      assert_equal name, infos['tenant']

      # # Restore
      # Ekylibre::Tenant.send(:restore, file, tenant: 'foobarbaz')
      # assert Ekylibre::Tenant.exist?('foobarbaz')
    end

    test 'valid names of tenants' do
      %w[farm my_farm farm-2 2024].each { |name| assert Ekylibre::Tenant.valid_name?(name), name }
      ['', 'Farm', '../farm', 'farm/x', 'storage', 'public', 'a b'].each { |name| assert_not Ekylibre::Tenant.valid_name?(name), name }
    end
  end
end
