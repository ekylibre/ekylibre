import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';

// Map layers page: answers of the remote (lib/ujs) "by default" and
// "delete" links (former backend/map_backgrounds.js)
export default class extends Controller {
    connect() {
        const unbindDefault = on(this.element, 'ajax:success', '.map-layer-by-default', (_event, link) => {
            document.querySelectorAll('.map-layer-by-default.active').forEach((active) => active.classList.remove('active'));
            link.classList.toggle('active');
        });
        const unbindDelete = on(this.element, 'ajax:success', '.map-layer-delete a', (_event, link) => {
            const container = link.closest('.map-layer-container');
            if (container) container.remove();
        });
        this.unbind = () => { unbindDefault(); unbindDelete(); };
    }

    disconnect() {
        this.unbind();
    }
}
