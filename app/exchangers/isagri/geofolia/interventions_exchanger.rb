# frozen_string_literal: true

module Isagri
  module Geofolia
    class InterventionsExchanger < ActiveExchanger::Base
      category :plant_farming
      vendor :isagri

      def import
        # Unzip file (Action.Json / Field.Json)
        dir = w.tmp_dir
        Zip::File.open(file) do |zile|
          zile.each do |entry|
            entry.extract(destination_directory: dir.to_s, create_parent_directories: true)
          end
        end

        # parse file
        data_file = File.read(dir.join("Field.Json").to_s)

        begin
          clusters = JSON.parse(data_file, quirks_mode: true)
          # import field
          puts clusters.inspect
          clusters['Fields'].each do |field|
            puts field['HarvestYear'].inspect
            puts field['Id'].inspect
          end
        rescue JSON::JSONError, ArgumentError => e
          puts e.to_s.inspect
        end
        true
      end

      protected

        # @return [Import]
        def import_resource
          @import_resource ||= Import.find(options[:import_id])
        end

        def provider_value(**data)
          { vendor: self.class.vendor, name: provider_name, id: import_resource.id, data: data }
        end

        def provider_name
          :geofolia_interventions
        end

    end
  end
end
