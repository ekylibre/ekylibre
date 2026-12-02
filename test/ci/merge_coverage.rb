# Merges the coverage of the CI shards (shards/*/.resultset.json) with the
# profile of .simplecov: HTML and Cobertura reports in coverage/, and a
# summary per group in the GitHub step summary when there is one
require 'simplecov'
require 'simplecov-cobertura'

files = Dir['shards/*/.resultset.json']
abort 'No coverage to merge' if files.empty?

SimpleCov.collate files, 'ekylibre' do
  formatter SimpleCov::Formatter::MultiFormatter.new([SimpleCov::Formatter::HTMLFormatter, SimpleCov::Formatter::CoberturaFormatter])

  at_exit do
    result = SimpleCov.result
    result.format!
    rows = [['All files', result.covered_percent, result.files.count]]
    rows += result.groups.map { |name, list| [name, list.covered_percent, list.count] }
    summary = ['## Coverage', '', "Merged from #{files.size} shards.", '', '| Files | Lines | Count |', '|---|---:|---:|']
    summary += rows.reject { |_, _, count| count.zero? }.map { |name, percent, count| format('| %s | %.1f %% | %d |', name, percent, count) }
    puts summary
    File.write(ENV['GITHUB_STEP_SUMMARY'], summary.join("\n") + "\n", mode: 'a') if ENV['GITHUB_STEP_SUMMARY']
  end
end
