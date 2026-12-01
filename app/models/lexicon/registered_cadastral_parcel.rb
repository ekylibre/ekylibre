# frozen_string_literal: true

# = Informations
#
# == License
#
# Ekylibre - Simple agricultural ERP
# Copyright (C) 2008-2009 Brice Texier, Thibaud Merigon
# Copyright (C) 2010-2012 Brice Texier
# Copyright (C) 2012-2014 Brice Texier, David Joulin
# Copyright (C) 2015-2023 Ekylibre SAS
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see http://www.gnu.org/licenses.
#
# == Table: registered_cadastral_parcels
#
#  centroid         :geometry({:srid=>4326, :type=>"st_point"})
#  id               :string           not null, primary key
#  net_surface_area :integer(4)
#  section          :string
#  section_prefix   :string
#  shape            :geometry({:srid=>4326, :type=>"multi_polygon"}) not null
#  town_insee_code  :string
#  work_number      :string
#
class RegisteredCadastralParcel < LexiconRecord
  include Lexiconable
  include Ekylibre::Lexicon::Remote::Dataset
  include Ekylibre::Record::HasShape
  has_many :cadastral_prices, class_name: 'RegisteredCadastralPrice', foreign_key: :cadastral_parcel_id, dependent: :restrict_with_exception
  has_many :cvi_cadastral_plants, foreign_key: :land_parcel_id, inverse_of: :land_parcel
  scope :find_with, ->(postal_code, section, work_number) { where('id LIKE ? and section = ? and work_number =?', "#{postal_code}%", section, work_number)}

  scope :in_bounding_box, lambda { |bounding_box|
    where("#{self.table_name}.shape && #{Geo.envelope_sql(bounding_box)}")
  }

  has_geometry :shape
  has_geometry :centroid, type: :point

  def label
    "#{section}#{work_number}"
  end

  def mutations
    if cadastral_prices.any?
      infos = []
      cadastral_prices.group_by { |d| d[:mutation_id] }.each do |mutation_id, items|
        item = {}
        item[:mutation_id] = mutation_id
        item[:mutation_on] = items.first.mutation_date
        item[:mutation_price] = items.first.cadastral_price
        item[:mutation_area] = items.collect(&:cadastral_parcel_area).compact.uniq.sum
        infos << item
      end
      infos
    else
      nil
    end
  end

  # Read from the Lexicon API while the table is empty (config/lexicon.yml)
  remote_dataset!
end
