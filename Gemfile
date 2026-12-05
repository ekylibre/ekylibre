# frozen_string_literal: true

source 'https://rubygems.org'

git_source(:github) do |repo_name|
  repo_name = "#{repo_name}/#{repo_name}" unless repo_name.include?("/")
  "https://github.com/#{repo_name}.git"
end

git_source(:gitlab) do |repo_name|
  repo_name = "#{repo_name}/#{repo_name}" unless repo_name.include?("/")
  "https://gitlab.com/#{repo_name}.git"
end

ruby '>= 4.0'

gem 'actionpack-xml_parser', '~> 2.0'
gem 'rack-cors' # CORS policy
gem 'rails', '~> 8.1.0'

# Reduces boot times through caching; required in config/boot.rb
gem 'bootsnap', '>= 1.1.0', require: false

# IRB and CLI
gem 'irb', '~> 1.3'
gem 'rake', '~> 13.0'

# TO REMOVE ASAP
gem 'ffaker', '~> 2.0' # Should not be present in production. Is used to generate names for Products.

# Database
gem 'activemodel-serializers-xml', '~> 1.0'
gem 'activerecord-postgis-adapter', '>= 11.0'
gem 'pg', '~> 1.0'
gem 'scenic'

# Multi-tenancy
gem 'ros-apartment', '~> 3.1', require: 'apartment'

# Assets: Propshaft serves them, Dart Sass builds the themes, import maps
# load the JavaScript modules (no Node.js)
gem 'dartsass-rails', '~> 0.5'
gem 'importmap-rails', '~> 2.1'
gem 'propshaft', '~> 1.1'
gem 'stimulus-rails', '~> 1.3'
gem 'turbo-rails', '~> 2.0'

# CSS
gem 'agric', github: 'ekylibre/agric', branch: 'master'
gem 'font-awesome-sass', '~> 5.15', require: false
# Bootstrap 5 SCSS (load path of Dart Sass, see config/initializers/dartsass.rb)
gem 'bootstrap', '~> 5.3', require: false

# JS
gem 'simple_calendar', '~> 3.1'

# Front
gem 'kaminari', '~> 1.1'
gem 'simple_form', '~> 5.1'

# View Engines
gem 'haml', '~> 5.2'
gem 'jbuilder', '~> 2.0'

# Ruby extensions
gem 'semantic', '~> 1.6'

# Exception analysis and metrics
# gem 'elastic-apm', '~> 3.4.0'
gem 'exception_notification', '~> 5.0'

# Manipulate map data
gem 'geocoder', '~> 1.6'
gem 'rgeo', '~> 3.1'
gem 'rgeo-geojson', '~> 2.1'
gem 'rgeo-proj4', '~> 5.0'
gem 'rgeo-shapefile', '~> 3.0'

# Background jobs, cache and Action Cable backed by the database (no Redis)
gem 'solid_cable', '~> 4.0'
gem 'solid_cache', '~> 1.0'
gem 'solid_queue', '~> 1.1'

# Reference data
# onoma 0.9.8 with Ruby 3 keyword arguments and Zeitwerk 2.x (upstream:
# gitlab.com/ekylibre/onoma pins zeitwerk ~> 2.4.0)
gem 'onoma', github: 'burisu/onoma', branch: 'ruby3-zeitwerk'

# Parse LALR or LR-1 grammars
gem 'treetop', '~> 1.6'

# Models helpers
gem 'acts_as_list', '~> 1.0'
gem 'awesome_nested_set', '~> 3.5'
gem 'deep_cloneable', '~> 3.2'
gem 'draper', '~> 4.0'
gem 'paranoia', '~> 3.0' # Hide and restore records without actually deleting them
gem 'state_machines-activerecord', '~> 0.9'
# 0.100+ runs transitions in fibers, which deadlocks with ActiveRecord's connection lock
gem 'state_machines', '< 0.100'
gem 'uuidtools', '~> 3.0'

# Authentication & Authorization
gem 'devise', '~> 5.0'
gem 'devise-i18n-views', '~> 0.3.7'
gem 'devise_invitable', '~> 2.0', '>= 2.0.14'
gem 'omniauth', '~> 2.1'
gem 'omniauth-rails_csrf_protection', '~> 2.0'
gem 'omniauth-oauth2', '~> 1.8'

# Attachments
gem 'image_processing', '~> 2.3'
# Variant processor of Active Storage (config/initializers/active_storage.rb),
# a soft dependency of image_processing
gem 'mini_magick', '~> 5.0'

# Emailing
gem 'liquid', '>= 4.0'

# I18n and localeapp
gem 'http_accept_language', '~> 2.1'
gem 'humanize', '~> 3.0'
gem 'i18n-complements', '>= 0.0.14'
gem 'i18n-js', '~> 3.8'

# Reporting: HTML (Liquid) templates rendered to PDF by WeasyPrint (Python binary)

# Import/Export
gem 'caxlsx'
gem 'charlock_holmes', '~> 0.7.7'
gem 'combine_pdf', '~> 1.0'
gem 'gpgme', '~> 2.0'
gem 'holidays' # Deal with statutory and other holidays
gem 'luhn', '~> 3.0'
gem 'marcel', '~> 1.0'
gem 'nokogiri', '~> 1.19', '>= 1.19.5'
gem 'prawn', '~> 2.4'
gem 'prawn-table'
gem 'rodf', '~> 1.0'
gem 'roo', '~> 4.0'
gem 'rubyzip', '~> 3.4'
gem 'sepa_king', '~> 0.14.0'
gem 'xml_errors_parser', github: 'ekylibre/xsd_errors_parser', branch: 'main'

# Web services
gem 'faraday', '~> 2.5'
gem 'savon', '~> 2.18'
gem 'stripe'

# Used to convert markdown to html
gem 'kramdown', '~> 2.4'
gem 'kramdown-parser-gfm', '~> 1.1'

# for loading lexicon 5 in test mode
gem 'lexicon-common', '~> 0.2.0'

# Gems removed from the Ruby standard library
gem 'base64'
gem 'bigdecimal'
gem 'csv'
gem 'nkf' # kconv, required by httpi (Savon)
gem 'observer'
gem 'ostruct'
gem 'rss'

# Application server
gem 'puma', '~> 8.1'

group :development do
  gem 'bullet', '~> 8.0'

  gem 'better_errors', '~> 2.9'
  gem 'rack-mini-profiler'
  # Get the time of a process
  gem 'ruby-prof', '~> 2.0'

  # Code metrics
  gem 'haml_lint', '0.40.0', require: false
  gem 'rails_best_practices', '~> 1.20', require: false
  gem 'rubocop', '1.11.0', require: false
  gem 'rubocop-ast', '1.15.0', require: false

  # Access an IRB console on exception pages or by using <%= console %> in views
  gem 'web-console', '~> 4.2'

  gem 'letter_opener', '~> 1.7'
end

group :development, :test do
  gem 'dotenv', '~> 3.2'

  gem 'pry', '~> 0.14'
  gem 'debug', '>= 1.9', require: false
  gem 'pry-rails', '~> 0.3.11'

  # gem 'listen', '>= 3.0.5', '< 3.2' See config/environments/development.rb:68

  gem 'yard', '~> 0.9.26'
end

group :test do
  # Freeze time for demo and/or tests
  gem 'timecop', '~> 0.9'

  gem 'shoulda-context', '~> 2.0'

  gem 'database_cleaner-active_record', '~> 2.0'

  gem 'minitest', '~> 5.25'
  gem 'minitest-reporters', '~> 1.4'

  gem 'factory_bot', '< 5'

  gem 'simplecov', '~> 0.21.2'
  gem 'simplecov-cobertura', '~> 3.2'

  gem 'rails-controller-testing', '~> 1.0'

  gem 'vcr', '~> 6.2'
  gem 'webmock', '~> 4.3'
end

# Load Gemfile.local, Gemfile.plugins, plugins', and custom Gemfiles
gemfiles = Dir.glob(File.expand_path('../{plugins/*/Gemfile,Gemfile.*}', __FILE__)).keep_if{|e| e !~/(.lock)$/}
gemfiles << ENV['CUSTOM_PLUGIN_GEMFILE'] unless ENV['CUSTOM_PLUGIN_GEMFILE'].nil?
gemfiles.each do |file|
  next unless File.readable?(file)

  eval_gemfile(file)
end
