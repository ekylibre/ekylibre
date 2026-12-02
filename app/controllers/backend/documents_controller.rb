# == License
# Ekylibre - Simple agricultural ERP
# Copyright (C) 2008-2011 Brice Texier, Thibaud Merigon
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
  class DocumentsController < Backend::BaseController
    unroll

    manage_restfully

    # manage_restfully_picture

    # respond_to :html, :json, :xml

    def self.list_conditions
      search1 = search_conditions(documents: %i[name])
      lambda do
        c = instance_exec(&search1)
        if params[:created_at].present? && params[:created_at].to_s != 'all'
          c[0] << " AND #{Document.table_name}.created_at::DATE BETWEEN ? AND ?"
          if params[:created_at].to_s == 'interval'
            c << params[:created_at_started_on]
            c << params[:created_at_stopped_on]
          else
            interval = params[:created_at].to_s.split('_')
            c << interval.first
            c << interval.second
          end
        end
        if params[:nature].present?
          c[0] << " AND #{Document.table_name}.nature = ?"
          c << params[:nature]
        end
        c
      end
    end

    list(conditions: list_conditions) do |t|
      t.action :destroy, if: :destroyable?
      t.column :mandatory, class: "center-align"
      t.column :ocr_presence, datatype: :boolean, class: "center-align"
      t.column :number, url: true
      t.column :name, url: true
      t.column :nature
      t.column :attachement_presence, datatype: :boolean, class: "center-align", hidden: true
      t.column :created_at
      t.column :file_updated_at, url: { format: :pdf }
      t.column :template, url: true
      t.column :file_pages_count, class: "center-align"
      t.column :file_size, class: "center-align"
      t.column :file_content_text, hidden: true
      t.column :file_fingerprint, hidden: true
    end

    def create
      if params[:document][:file]&.content_type&.match(/image/) || (params[:document][:file]&.size || 0) > 600_000
        # The uploaded file is removed at the end of the request: it is stored
        # as a blob for the job
        upload = permitted_params[:file]
        blob = ActiveStorage::Blob.create_and_upload!(io: upload.tempfile, filename: upload.original_filename, content_type: upload.content_type)
        document_params = permitted_params.to_h.except(:file)
        ImageDocumentCreationJob.perform_later(document_params, blob.signed_id, current_user.id)
        notify_success(:document_in_preparation)
        redirect_to backend_documents_path
      else
        @document = resource_model.new(permitted_params)
        return if save_and_redirect(@document, url: (params[:create_and_continue] ? { action: :new, continue: true } : (params[:redirect] || { action: :show, id: ->(record) { record.id } })), notify: ((params[:create_and_continue] || params[:redirect]) ? :record_x_created : false), identifier: :name)

        render(locals: { cancel_url: { action: :index }, with_continue: false })
      end
    end

    def show
      return unless @document = find_and_check

      @file_format = case @document.file_content_type
                     when 'application/xml'
                       :xml
                     when 'text/plain'
                       :text
                     when 'application/vnd.oasis.opendocument.spreadsheet'
                       :ods
                     when 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                       :xlsx
                     when 'application/zip'
                       :zip
                     else
                       :pdf
                     end

      respond_to do |format|
        format.html { t3e @document }
        format.json
        format.xlsx { send_data(@document.file.download, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: @document.file_file_name) }
        format.ods { send_data(@document.file.download, type: 'application/vnd.oasis.opendocument.spreadsheet', filename: @document.file_file_name) }
        format.xml { send_data(@document.file.download, type: 'application/xml', filename: @document.file_file_name) }
        format.text { send_data(@document.file.download, type: 'text/plain', filename: @document.file_file_name) }
        format.pdf { send_file(@document.file_path, disposition: 'inline', filename: @document.file_file_name) }
        format.jpg { send_file(@document.file_path(:thumbnail), type: 'image/jpeg', disposition: 'inline') }
        format.zip { send_file(@document.file_path, type: 'application/zip', filename: @document.name) }
      end
    end

    def purchase_scan
      return unless @document = Document.find(params[:id])

      if @document.attach_to_resource
        purchase_id = @document.attach_to_resource
        redirect_to backend_purchase_invoice_path(id: purchase_id)
      else
        # launch OCR to create metadata if does not exist
        PurchaseInvoiceClassifierJob.perform_later(params[:id], params[:vendor].to_s, current_user.id)
        notify_success(:document_in_preparation)
        redirect_to action: :show, id: @document.id
      end
    end

    def sale_scan
      return unless @document = Document.find(params[:id])

      if @document.attach_to_resource
        sale_id = @document.attach_to_resource
        redirect_to backend_sale_path(id: sale_id)
      else
        # launch OCR to create metadata if does not exist
        SaleClassifierJob.perform_later(params[:id], params[:vendor].to_s, current_user.id)
        notify_success(:document_in_preparation)
        redirect_to action: :show, id: @document.id
      end
    end

  end
end
