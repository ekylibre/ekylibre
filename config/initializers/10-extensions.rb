# Extensions of Ruby (lib/core_ext) and patches of Rails and of the gems
# (lib/rails_ext). Every file of these folders is listed here, in loading
# order: they are not autoloaded (config/application.rb).

Encoding.default_internal = Encoding::UTF_8
Encoding.default_external = Encoding::UTF_8

# Maybe/Some/None (core_ext/possibly) is required by config/application.rb

# core_ext/string redefines String#translate (characters) after core_ext/i18n
%w[
  i18n
  string
  time
  numeric
  big_decimal
  array
  hash
].each { |name| require Rails.root.join('lib', 'core_ext', name).to_s }

%w[
  translation_helpers
  active_model_inclusion
  active_support_duration
  active_record_relation
  haml_capture
  pdf_renderer
  state_machines
  delay_validation
  userstamp
  migrations
  rgeo
  onoma
  xml_errors_parser
].each { |name| require Rails.root.join('lib', 'rails_ext', name).to_s }
