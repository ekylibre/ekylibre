import { Controller } from '@hotwired/stimulus';

// Shape field edited on a map (input[data-map-editor], see MapsHelper and
// Backend::FormBuilder) with the ui.mapeditor widget (lib/map_editor)
export default class extends Controller {
    connect() {
        window.jQuery(this.element).mapeditor();
    }
}
