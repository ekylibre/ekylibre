import { Controller } from '@hotwired/stimulus';
import { setUpMapEditor } from 'lib/map_editor';

// Shape field edited on a map (input[data-map-editor], see MapsHelper and
// Backend::FormBuilder) with the mapeditor widget (lib/map_editor)
export default class extends Controller {
    connect() {
        setUpMapEditor(this.element);
    }
}
