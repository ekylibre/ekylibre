# frozen_string_literal: true

# JavaScript of the layouts: import map modules only (no build step). The
# legacy_globals module exposes globals to the legacy scripts, imported
# in order by the legacy module. Plugin scripts are deferred classic scripts:
# they run after the modules, in document order.
module JavascriptsHelper

  # Images used by the JavaScript code (digested paths)
  JAVASCRIPT_ASSETS = %w[
    icon/ipad.png
    leaflet/marker-icon.png leaflet/marker-icon-2x.png leaflet/marker-shadow.png
    map/pause-icon.png map/pause-icon-2x.png
    map/marker/sensor.png map/marker/sensor-2x.png map/marker/shadow.png
  ].freeze

  # Stimulus controllers of the whole page (app/javascript/controllers), set on
  # the body of the layouts: behaviours applying to every matching element,
  # including the ones inserted later
  GLOBAL_STIMULUS_CONTROLLERS = %w[selectors layout layout-toggles visibility-toggles remote-links item-filling dialogs active-lists wice-grids icebergs date-pickers nested-removal auto-calculate trade-items conditioning-units annotations delivery-items beehives].freeze

  def global_stimulus_controllers
    GLOBAL_STIMULUS_CONTROLLERS.join(' ')
  end

  def javascript_tags
    safe_join([
      here_api_key_tag,
      javascript_asset_paths_tag,
      javascript_importmap_tags('application'),
      javascript_import_module_tag('legacy_globals'),
      javascript_import_module_tag('legacy'),
      stimulus_controllers_tag,
      (javascript_include_tag(*Ekylibre::Plugin.javascripts, defer: true) if Ekylibre::Plugin.javascripts.any?)
    ], "\n")
  end

  # Key of the HERE geocoding API (address inputs), read by
  # services/GeocodingService: given at runtime now that no bundler
  # replaces process.env.HERE_API_KEY
  def here_api_key_tag
    tag.meta(name: 'here-api-key', content: ENV['HERE_API_KEY']) if ENV['HERE_API_KEY'].present?
  end

  # Registers the Stimulus controllers with static imports once the legacy
  # scripts are evaluated: they are connected before DOMContentLoaded, so
  # before the legacy behaviours are set up (selectors initialization…)
  def stimulus_controllers_tag
    javascript_tag(JavascriptsHelper.stimulus_controllers_registration, type: 'module')
  end

  # Module registering every controller of app/javascript/controllers
  # (a/b_c_controller.js is registered as a--b-c), cached when eager loading
  def self.stimulus_controllers_registration
    return @stimulus_controllers_registration if @stimulus_controllers_registration

    root = Rails.root.join('app/javascript/controllers')
    names = Dir.glob('**/*_controller.js', base: root).sort.map { |path| path.delete_suffix('.js') }
    lines = ["import { application } from 'controllers/application';"]
    names.each_with_index { |name, index| lines << "import c#{index} from 'controllers/#{name}';" }
    names.each_with_index do |name, index|
      identifier = name.delete_suffix('_controller').tr('_', '-').gsub('/', '--')
      lines << "application.register('#{identifier}', c#{index});"
    end
    registration = lines.join("\n")
    @stimulus_controllers_registration = registration if Rails.application.config.eager_load
    registration
  end

  def javascript_asset_paths_tag
    paths = JAVASCRIPT_ASSETS.index_with { |path| asset_path(path) }
    javascript_tag("window.EkylibreAssets = #{paths.to_json};")
  end
end
