// Legacy libraries (vendor/javascript/legacy) and their extensions
// (app/javascript/lib), imported in their historical loading order: the
// vendored ones are modules whose top-level declarations stay global (see
// the "Converted from a classic script" headers). Their widgets are set up by
// Stimulus controllers (app/javascript/controllers).

import 'legacy/jquery-rails/jquery';
import 'legacy/jquery-rails/jquery_ujs';
import 'legacy/remotipart/jquery.iframe-transport';
import 'legacy/remotipart/jquery.remotipart';
import 'lib/jquery_turbo_patch';
import 'lib/behave_compat';
import 'lib/legacy_setup';
import 'legacy/cocoon/cocoon';
import 'lib/jquery_ext';
import 'lib/selector';
import 'legacy/bootstrap-sass/bootstrap/tooltip';
import 'legacy/bootstrap-sass/bootstrap/dropdown';
import 'legacy/vendor/jstz';
import 'legacy/vendor/heatmap';
import 'legacy/vendor/geographiclib';
import 'legacy/cartography/leaflet-reactive_measure/dist/reactive_measure';
import 'legacy/vendor/leaflet/fullscreen';
import 'legacy/vendor/leaflet/providers';
import 'legacy/vendor/leaflet/heatmap';
import 'legacy/vendor/leaflet/easy-button';
import 'legacy/vendor/leaflet/modal';
import 'lib/leaflet/draw_i18n';
import 'lib/calcul_install';
import 'legacy/bootstrap-sass/bootstrap/modal';
import 'legacy/actioncable/action_cable';
import 'legacy/npm/echarts/dist/echarts.min';
import 'lib/core_ext';
import 'lib/leaflet/geographic_util_patch';
import 'lib/leaflet/ghost_label';
import 'lib/leaflet/ghost_label_cluster';
import 'lib/leaflet/layers_scheduler';
import 'lib/leaflet/leaflet-custom-attribution';
import 'lib/leaflet/reactive_measure_patch';
import 'lib/leaflet/sensor_default_icon';
import 'lib/map_editor';
import 'lib/mapeditor/simple';
import 'lib/mapeditor/categories';
import 'lib/map_marker';
import 'lib/mapeditor/optional';
import 'legacy/bootstrap-sass/bootstrap/popover';
import 'lib/visualization/color';
import 'lib/visualization';
import 'lib/visualization/band';
import 'lib/visualization/gradient';
import 'lib/visualization/bubbles';
import 'lib/visualization/categories';
import 'lib/visualization/choropleth';
import 'lib/visualization/heatmap';
import 'lib/visualization/path';
import 'lib/visualization/paths';
import 'lib/visualization/points';
import 'lib/visualization/point_group';
import 'lib/visualization/polyline';
import 'lib/visualization/simple';
import 'lib/visualization/optional';
import 'lib/visualization/pause_group';
import 'lib/visualization/sensor_group';
import 'legacy/vendor/leaflet/L.KML';
