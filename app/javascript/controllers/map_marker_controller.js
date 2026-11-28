import { Controller } from '@hotwired/stimulus';

// Point field set with a marker on a map (data-map-marker, see
// Backend::FormBuilder) with the ui.mapmarker widget (lib/map_marker)
export default class extends Controller {
    connect() {
        window.jQuery(this.element).mapmarker();
    }
}
