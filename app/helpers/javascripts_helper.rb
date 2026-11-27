# frozen_string_literal: true

# JavaScript of the layouts: import map modules only (no build step). The
# legacy_globals module exposes globals to the legacy jQuery scripts, imported
# in order by the legacy module. Plugin scripts are deferred classic scripts:
# they run after the modules, in document order.
module JavascriptsHelper

  # Images used by the JavaScript code (digested paths)
  JAVASCRIPT_ASSETS = %w[
    leaflet/marker-icon.png leaflet/marker-icon-2x.png leaflet/marker-shadow.png
    map/pause-icon.png map/pause-icon-2x.png
    map/marker/sensor.png map/marker/sensor-2x.png map/marker/shadow.png
  ].freeze

  # Stimulus controllers of the whole page (app/javascript/controllers), set on
  # the body of the layouts: behaviours applying to every matching element,
  # including the ones inserted later
  GLOBAL_STIMULUS_CONTROLLERS = %w[date-pickers nested-removal auto-calculate].freeze

  def global_stimulus_controllers
    GLOBAL_STIMULUS_CONTROLLERS.join(' ')
  end

  def javascript_tags
    safe_join([
      javascript_asset_paths_tag,
      javascript_importmap_tags('application'),
      javascript_import_module_tag('legacy_globals'),
      javascript_import_module_tag('legacy'),
      (javascript_include_tag(*Ekylibre::Plugin.javascripts, defer: true) if Ekylibre::Plugin.javascripts.any?)
    ], "\n")
  end

  def javascript_asset_paths_tag
    paths = JAVASCRIPT_ASSETS.index_with { |path| asset_path(path) }
    javascript_tag("window.EkylibreAssets = #{paths.to_json};")
  end
end
