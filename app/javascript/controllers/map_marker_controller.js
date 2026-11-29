import { Controller } from '@hotwired/stimulus';
import { setUpMapMarker } from 'lib/map_marker';

// Point field set with a marker on a map (data-map-marker, see
// Backend::FormBuilder) with the mapmarker widget (lib/map_marker)
export default class extends Controller {
    connect() {
        setUpMapMarker(this.element);
    }
}
