require 'test_helper'

module Upgrade
  # Pages load their assets with Propshaft, import maps and Dart Sass (no
  # Sprockets, Webpacker nor Node.js), in the order the legacy scripts need
  class LayoutAssetsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    tests Backend::DashboardsController

    setup do
      sign_in(create(:user))
    end

    test 'backend layout loads modules, legacy scripts and theme' do
      get :home
      assert_response :success
      body = response.body

      assert_includes body, 'window.EkylibreAssets'
      assert_select 'script[type=importmap]', 1
      assert_includes body, 'import "application"'
      assert_includes body, 'import "legacy_globals"'
      assert_select 'link[rel=stylesheet][href*="themes/tekyla/all"]'

      # Legacy scripts are modules imported after the globals they rely on
      assert_includes body, 'import "legacy"'
      assert body.index('import "legacy_globals"') < body.index('import "legacy"')
      refute css_select('script[src]').any? { |script| script['src'].include?('jquery') }, 'jQuery is not loaded'
      importmap = JSON.parse(css_select('script[type=importmap]').first.text)['imports']
      refute importmap.keys.any? { |name| name.include?('jquery') }, 'jQuery is not pinned'
      assert importmap.key?('lib/legacy_setup')
      # Bootstrap 5 (with Popper) replaces the Bootstrap 3 jQuery plugins
      assert importmap.key?('bootstrap')
      assert importmap.key?('@popperjs/core')
      refute importmap.keys.any? { |name| name.include?('bootstrap-sass') }
      # Controllers are registered with static imports after the legacy
      # scripts, to be connected before the selectors are initialized
      assert_includes body, "application.register('trade-items', "
      assert body.index('import "legacy"') < body.index("import { application } from 'controllers/application'")
      refute_includes body, '/packs/'
      refute_match(/turbolinks/i, body)
    end

    test 'every module imported by the legacy entry is pinned and keeps the historical order' do
      imports = Rails.root.join('app/javascript/legacy.js').read.scan(/^import '([^']+)';/).flatten
      pinned = JSON.parse(Rails.application.importmap.to_json(resolver: ActionController::Base.helpers))['imports'].keys
      imports.each { |name| assert_includes pinned, name, "Module #{name} is not pinned" }
      assert_equal 'lib/legacy_setup', imports.first, 'Rails behaviours and nested fields are set up first'
    end

    test 'no script uses jQuery' do
      scripts = Dir.glob('app/javascript/**/*.js', base: Rails.root)
      scripts += Dir.glob('app/views/**/*.haml', base: Rails.root)
      users = scripts.select do |path|
        Rails.root.join(path).read.lines.any? { |line| line !~ %r{^\s*(//|-#)} && line =~ /\bjQuery\b|\$\(|\$\.(fn|ajax|get|post)\b/ }
      end
      assert_empty users, 'jQuery is not available anymore'
    end

    test 'every Stimulus controller is registered under its identifier' do
      registration = JavascriptsHelper.stimulus_controllers_registration
      controllers = Dir.glob('**/*_controller.js', base: Rails.root.join('app/javascript/controllers'))
      assert_equal controllers.size, registration.scan('application.register(').size
      assert_includes registration, "import c0 from 'controllers/"
      assert_includes registration, "application.register('list-selection-button', "
    end

    test 'every theme compiles with Dart Sass' do
      Ekylibre::Application.instance.themes.each do |theme|
        source = Rails.root.join('app', 'assets', 'stylesheets', 'themes', theme.name, 'all.scss')
        css, error, status = Open3.capture3('bundle', 'exec', 'dartsass', '--quiet', '--no-source-map',
                                            *Rails.application.config.dartsass.build_options.grep(/\A--load-path=/),
                                            source.to_s)
        assert status.success?, "Theme #{theme.name} does not compile: #{error.lines.first(5).join}"
        # Rules of the stylesheets formerly provided by gems (cartography, agric…)
        assert_includes css, '.marker-origin', "Theme #{theme.name} misses the cartography rules"
        # Bootstrap 5 components and utilities used by the markup
        assert_includes css, '--bs-dropdown-bg', "Theme #{theme.name} misses the Bootstrap 5 dropdowns"
        assert_includes css, '.float-end', "Theme #{theme.name} misses the Bootstrap 5 utilities"
      end
    end

    test 'images used by JavaScript are digested assets' do
      JavascriptsHelper::JAVASCRIPT_ASSETS.each do |path|
        assert Rails.application.assets.load_path.find(path), "Missing image #{path}"
      end
    end
  end
end
