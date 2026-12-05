namespace :test do
  parts = [
    :concepts,
    :controllers,
    :exchangers,
    :helpers,
    :jobs,
    :lib,
    :models,
    :services,
    # misc
    :validators # , :decorators, :javascripts
  ]

  parts.each do |p|
    full_task_name = "test:#{p}"
    Rake::Task[full_task_name].clear if Rake::Task.task_defined? full_task_name

    desc "Test #{full_task_name}"
    task p => 'test:prepare' do
      $LOAD_PATH << 'test'
      Rails::TestUnit::Runner.rake_run(["test/#{p}"])
    end
  end

  # GIT test task
  desc "Run tests in edited test files (added or modified since BASE, core by default)"
  task :git do
    $LOAD_PATH << 'test'
    files = IO.popen(['git', 'diff', '--name-only', '--diff-filter=AM', ENV.fetch('BASE', 'core'), '--', 'test'], chdir: Rails.root, &:read)
              .lines(chomp: true)
              .grep(%r{\Atest/.*?_test\.rb\z})
              .select { |p| Rails.root.join(p).exist? }
    if files.empty?
      puts "No test file to run!"
    else
      Rails::TestUnit::Runner.rake_run(files)
    end
  end
end
