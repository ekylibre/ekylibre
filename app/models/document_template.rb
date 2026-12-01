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
# == Table: document_templates
#
#  active         :boolean          default(FALSE), not null
#  archiving      :string           not null
#  by_default     :boolean          default(FALSE), not null
#  created_at     :datetime         not null
#  creator_id     :integer(4)
#  file_extension :string           default("xml")
#  formats        :string
#  id             :integer(4)       not null, primary key
#  language       :string           not null
#  lock_version   :integer(4)       default(0), not null
#  managed        :boolean          default(FALSE), not null
#  name           :string           not null
#  nature         :string           not null
#  signed         :boolean          default(FALSE), not null
#  updated_at     :datetime         not null
#  updater_id     :integer(4)
#

# Sources are stored in :private/reporting/:id/content.xml
class DocumentTemplate < ApplicationRecord
  # Formats of the printed documents, the first one is the default
  FORMATS = %w[pdf].freeze

  has_enum :archiving, in: %i[none_of_template first_of_template last_of_template none first last], default: :none, predicates: { prefix: true }
  # html: Liquid HTML template rendered by WeasyPrint
  # odt, xml: legacy odf-report and Jasper templates (no longer printable)
  has_enum :file_extension, in: %i[html xml odt], default: :html, predicates: true
  refers_to :language
  refers_to :nature, class_name: 'DocumentNature'
  has_many :documents, class_name: 'Document', foreign_key: :template_id, dependent: :nullify, inverse_of: :template
  # [VALIDATORS[ Do not edit these lines directly. Use `rake clean:validations`.
  validates :active, :by_default, :managed, :signed, inclusion: { in: [true, false] }
  validates :archiving, :language, :nature, presence: true
  validates :formats, length: { maximum: 500 }, allow_blank: true
  validates :name, presence: true, length: { maximum: 500 }
  # ]VALIDATORS]
  validates :language, length: { allow_nil: true, maximum: 3 }
  validates :archiving, :nature, length: { allow_nil: true, maximum: 60 }
  validates :nature, inclusion: { in: nature.values }

  selects_among_all scope: :nature

  # default_scope order(:name)
  scope :of_nature, lambda { |*natures|
    natures.flatten!
    natures.compact!
    return none unless natures.respond_to?(:any?) && natures.any?

    invalids = natures.select { |nature| Onoma::DocumentNature[nature].nil? }
    if invalids.any?
      raise ArgumentError.new("Unknown nature(s) for a DocumentTemplate: #{invalids.map(&:inspect).to_sentence}")
    end

    where(nature: natures, active: true).order(:name)
  }

  protect(on: :destroy) do
    documents.any?
  end

  before_validation do
    # TODO: Change this when signed can be set with a form
    self.signed ||= DocumentTemplate.where(nature: nature, managed: true).any? { |e| e.signed }
    # Set file_extension to odt if source content type == odt

    self.file_extension = :html if source_file.present?

    # Check that given formats are all known
    unless formats.empty?
      self.formats = formats.to_s.downcase.strip.split(/[\s\,]+/).delete_if do |f|
        !FORMATS.include?(f)
      end.join(', ')
    end
  end

  after_save do
    # Install file after save only
    if (file = source_file).present?
      import_template_file file
    end
  end

  # Updates archiving methods of other templates of same nature
  after_save do
    if archiving.to_s =~ /\_of\_template$/
      self.class.where('nature = ? AND NOT archiving LIKE ? AND id != ?', nature, '%_of_template', id).update_all("archiving = archiving || '_of_template'")
    else
      self.class.where('nature = ? AND id != ?', nature, id).update_all(archiving: archiving)
    end
  end

  # Always after protect on destroy
  after_destroy do
    FileUtils.rm_rf(source_dir) if source_dir.exist?
  end

  # Install the source of a document template
  # with all its dependencies
  attr_writer :source

  # Returns source value
  attr_reader :source

  # Returns the expected dir for the source file
  def source_dir
    self.class.sources_root.join(id.to_s)
  end

  # Returns the expected path for the source file
  def source_path
    source_dir.join("content.#{self.file_extension}")
  end

  # Converts a custom template still stored in the former format (ODT of
  # odf-report, from instances older than the Liquid/WeasyPrint printing) to
  # Liquid HTML, keeping the original beside it. Returns true when the
  # template can be printed as HTML. Managed templates are read from the
  # application (config/locales/*/reporting) and need nothing.
  def convert_to_html!
    return true if managed? || (html? && source_path.exist?)

    odt_path = source_dir.join('content.odt')
    unless odt_path.exist?
      Rails.logger.warn "Document template ##{id} (#{nature}): no ODT source to convert (#{file_extension})"
      return false
    end

    html_path = source_dir.join('content.html')
    File.write(html_path, Ekylibre::DocumentManagement::OdtConverter.new.convert(odt_path))
    update_columns(file_extension: 'html')
    true
  rescue Ekylibre::DocumentManagement::OdtConverter::ConversionError, SystemCallError => e
    Rails.logger.error "Document template ##{id} (#{nature}) cannot be converted: #{e.message}"
    false
  end

  # Path of the Liquid HTML source to print with: the converted source of a
  # custom template, or the application one of its nature when the custom
  # template cannot be converted (Jasper XML, broken ODT)
  def printable_source_path(provider = Ekylibre::DocumentManagement::TemplateFileProvider.build)
    return provider.find_by_nature(nature) if managed?
    return source_path if convert_to_html!

    provider.find_by_nature(nature)
  end

  # Returns the list of formats of the templates
  def formats
    (self['formats'].blank? ? FORMATS : self['formats'].strip.split(/[\s\,]+/))
  end

  def formats=(value)
    self['formats'] = (value.is_a?(Array) ? value.join(', ') : value.to_s)
  end

  # Archive the document using the given archiving method
  def document(data_or_path, key, _format, options = {})
    return nil if archiving_none? || archiving_none_of_template?

    # Gets historic of document
    archives = Document.where(nature: nature, key: key, mandatory: false).where.not(template_id: nil)
    archives_of_template = archives.where(template_id: id)

    # Checks if archiving is expected
    return nil unless (archiving_first? && archives.empty?) ||
      (archiving_first_of_template? && archives_of_template.empty?) ||
      archiving.to_s =~ /\A(last|all)(\_of\_template)?\z/

    # Lists last documents to remove after archiving
    removables = []
    if archiving_last?
      removables = archives.pluck(:id)
    elsif archiving_last_of_template?
      removables = archives_of_template.pluck(:id)
    end

    # Creates document if not exist
    document = Document.create!(nature: nature, key: key, name: (options[:name] || tc('document_name', nature: nature.l, key: key)), file: File.open(data_or_path), template_id: id)

    # Removes useless docs
    Document.destroy removables

    document
  end

  @@load_path = []
  mattr_accessor :load_path

  class << self
    def find_active_template(name, extension = nil)
      attributes = name.is_a?(Integer) ? { id: name } : { by_default: true, nature: name.to_s }
      attributes.merge!(file_extension: extension) if extension
      find_by(active: true, **attributes)
    end

    # Returns the root directory for the document templates's sources
    def sources_root
      Ekylibre::Tenant.private_directory.join('reporting')
    end

    # Loads in DB all default document templates
    def load_defaults(options = {})
      locale = (options[:locale] || Preference[:language] || I18n.locale).to_s

      file_provider = Ekylibre::DocumentManagement::TemplateFileProvider.build(locale: locale)

      ApplicationRecord.transaction do
        manageds = where(managed: true).select(&:destroyable?)
        nature.values.each do |nature|
          template_path = file_provider.find_by_nature(nature)

          if template_path.nil?
            Rails.logger.warn "Cannot load a default document template #{nature}: No file found at #{template_path}"
          else
            File.open(template_path, 'rb:UTF-8') do |f|
              template = find_by(nature: nature, managed: true)
              if template.nil?
                document_nature = Onoma::DocumentNature.find(nature)
                template = new(nature: nature, managed: true, active: document_nature.active, by_default: false, archiving: 'last', signed: document_nature.signed)
              end

              manageds.delete(template)

              template.attributes = { source: f, language: locale }
              template.name ||= template.nature.l
              template.save!
            end
            Rails.logger.info "Load a default document template #{nature}"
          end
        end
        destroy(manageds.map(&:id))
      end
      true
    end
  end

  private

    def source_file
      if @source.nil?
        nil
      elsif @source.is_a? File
        @source
      else
        @source.try(:tempfile)
      end
    end

    # Stores the template as Liquid HTML. ODT templates (odf-report) are
    # converted with bin/odt2liquid.
    def import_template_file(template_file)
      FileUtils.mkdir_p(source_dir)
      content = if Printers::MimeTypeGuesser.new.guess(template_file) == 'application/vnd.oasis.opendocument.text'
                  Ekylibre::DocumentManagement::OdtConverter.new.convert(template_file.path)
                else
                  template_file.rewind
                  template_file.read.force_encoding('UTF-8')
                end
      File.write(source_path, content)
    end
end

# Load default path
DocumentTemplate.load_path << Rails.root.join('config', 'locales')
