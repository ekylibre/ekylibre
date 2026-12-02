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
# == Table: registered_area_items
#
#  id     :string           not null, primary key
#  lines  :geometry({:srid=>4326, :type=>"multi_line_string"})
#  name   :jsonb
#  nature :string
#  point  :geometry({:srid=>4326, :type=>"st_point"})
#  shape  :geometry({:srid=>4326, :type=>"multi_polygon"})
#
class RegisteredAreaItem < LexiconRecord
  include Lexiconable
  include Ekylibre::Lexicon::Remote::Dataset
  include Ekylibre::Record::HasShape

  has_geometry :shape
  has_geometry :lines, type: :multi_line_string
  has_geometry :point, type: :point

  scope :in_bounding_box, lambda { |bounding_box|
    where(<<-SQL)
      registered_area_items.shape && #{Geo.envelope_sql(bounding_box)}
      OR registered_area_items.lines && #{Geo.envelope_sql(bounding_box)}
      OR registered_area_items.point && #{Geo.envelope_sql(bounding_box)}
    SQL
  }

  scope :of_nature, ->(nature) { where(nature: nature.to_s) }

  # TODO: improve this once PostGIS has been updated to 2.5 as ST_Intersects now supports GEOMETRYCOLLECTION
  scope :buffer_intersecting, lambda { |buffer, *geometries|
    union = geometries.reduce { |geometry, union| union.merge(geometry) }
    bounding_box = Geo.new_geometry(union).buffer(buffer).bounding_box

    in_bounding_box(bounding_box.to_bbox_string)
      .where("ST_Intersects(ST_Buffer(shape::geography, #{buffer}), '#{union}')
              OR ST_Intersects(ST_Buffer(lines::geography, #{buffer}), '#{union}')
              OR ST_Intersects(ST_Buffer(point::geography, #{buffer}), '#{union}')")
  }

  def name
    self[:name].present? ? self[:name]['fra'] : nil
  end

  def geometry
    shape || lines || point
  end

  # Read from the Lexicon API while the table is empty (config/lexicon.yml)
  remote_dataset!
end
