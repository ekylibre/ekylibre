# == License
# Ekylibre - Simple agricultural ERP
# Copyright (C) 2014 Brice Texier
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
# along with this program.  If not, see <http://www.gnu.org/licenses/>.
#

module Backend
  module CellsHelper

    # No data permit to mark cell as empty
    def no_data
      # content_tag(:div, :no_data.tl, class: 'no-data')
      nil
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def popover_description(title, description)
      icon = content_tag(:i, nil, title: title, type: "button", data: { content: description, bs_toggle: 'popover', cell: "info", controller: 'popover' })
      content_tag(:div, icon, class: 'cell-header ')
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def cell_footer(content)
      content_tag(:div, content, class: 'cell-footer')
    end

    def errored
      content_tag(:div, :internal_error.tl, class: 'internal-error')
    end
  end
end
