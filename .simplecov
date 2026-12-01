# Coverage profile of the tests (test/test_helper.rb) and of the coverage
# report merging the shards of the CI (.github/workflows/tests.yml)
SimpleCov.profiles.define 'ekylibre' do
  load_profile 'rails'
  add_group 'Concepts', 'app/concepts'
  add_group 'Decorators', 'app/decorators'
  add_group 'Integrations', 'app/integrations'
  add_group 'Interactors', 'app/interactors'
  add_group 'Queries', 'app/queries'
  add_group 'Services', 'app/services'
  add_group 'Exchangers', 'app/exchangers'
  add_group 'Validators', 'app/validators'
  add_filter do |source_file|
    source_file.lines.count < 7
  end
end
