# Lexicon tasks
namespace :lexicon do
  desc 'Load the reference data of config/lexicon.yml from the Lexicon package repository (LEXICON_SOURCE=legacy: former MinIO package of .lexicon-version)'
  task load: :environment do
    if ENV['LEXICON_SOURCE'] == 'legacy'
      Ekylibre::Lexicon.load
    else
      Ekylibre::Lexicon::PackageLoader.new.load(force: true)
    end
  end

  desc 'Load the Lexicon packages again when the repository designates new versions'
  task update: :environment do
    Ekylibre::Lexicon::PackageLoader.new.load(force: false)
  end

  desc 'Versions of the Lexicon packages: loaded and designated by the repository'
  task status: :environment do
    loader = Ekylibre::Lexicon::PackageLoader.new(output: nil)
    loaded = loader.loaded_versions
    loader.wanted_versions.each do |name, version|
      puts format('%-30s %-14s %s', name, loaded[name] || '-', loaded[name] == version ? 'up to date' : "-> #{version}")
    end
    remote = Ekylibre::Lexicon::PackageLoader.remote_datasources
    puts "Read from #{Ekylibre::Lexicon::Remote.client.base_url}: #{remote.join(', ')}"
  end

  desc 'Download and load a lexicon from params mentionned in LEX_VERSION'
  task download: :environment do
    version_name = ENV['LEX_VERSION'] || ENV['lex_version']
    Ekylibre::Lexicon.download(version_name.to_s)
  end

  desc 'Activate a lexicon mentionned in params LEX_VERSION already loaded, keep old lexicon version in DB if params KEEP=true'
  task activate: :environment do
    version_name = ENV['LEX_VERSION'] || ENV['lex_version']
    keep_lexicon_versions = ENV['KEEP'] || ENV['keep'] || false
    Ekylibre::Lexicon.activate(version_name.to_s, keep_lexicon_versions)
  end

end
