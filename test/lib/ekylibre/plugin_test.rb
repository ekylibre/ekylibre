require 'test_helper'

module Ekylibre
  class PluginTest < Ekylibre::Testing::ApplicationTestCase
    setup do
      @javascripts = Plugin.javascripts.dup
      @stylesheets = Plugin.stylesheets.deep_dup
    end

    teardown do
      Plugin.javascripts.replace(@javascripts)
      Plugin.stylesheets.replace(@stylesheets)
      Plugin.generate_themes_stylesheets
    end

    test 'scripts of the plugins are added once' do
      Extension.insert_js_file('dummy/application')
      Extension.insert_js_file('dummy/application.js')

      assert_equal 1, Plugin.javascripts.count('dummy/application.js')
    end

    test 'stylesheets of the plugins are imported by their themes' do
      Extension.insert_css_file('dummy/everywhere')
      Extension.insert_css_file('dummy/tekyla_only', themes: 'tekyla')

      tekyla = Plugin::THEME_ADDONS_DIRECTORY.join('themes', 'tekyla', 'plugins.scss').read
      margarita = Plugin::THEME_ADDONS_DIRECTORY.join('themes', 'margarita', 'plugins.scss').read
      assert_includes tekyla, '@import "dummy/everywhere";'
      assert_includes tekyla, '@import "dummy/tekyla_only";'
      assert_includes margarita, '@import "dummy/everywhere";'
      assert_not_includes margarita, 'dummy/tekyla_only'
    end

    test 'plugin objects give the themes of the application' do
      assert_includes Ekylibre::Application.instance.themes.map(&:name), 'tekyla'
    end
  end
end
