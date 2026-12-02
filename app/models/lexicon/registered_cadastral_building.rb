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
# == Table: registered_cadastral_buildings
#
#  centroid :geometry({:srid=>4326, :type=>"st_point"})
#  id       :integer(4)       not null, primary key
#  nature   :string
#  shape    :geometry({:srid=>4326, :type=>"multi_polygon"}) not null
#
class RegisteredCadastralBuilding < LexiconRecord
  include Lexiconable
  include Ekylibre::Lexicon::Remote::Dataset
  include Ekylibre::Record::HasShape
  has_geometry :shape
  has_geometry :centroid, type: :point

  # Read from the Lexicon API while the table is empty (config/lexicon.yml)
  remote_dataset!
end
