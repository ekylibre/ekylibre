import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Map layers page: answers of the remote (jquery_ujs) "by default" and
// "delete" links (former backend/map_backgrounds.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const unbindDefault = onJQueryEvents(this.element, 'ajax:success', function () {
            $('.map-layer-by-default.active').removeClass('active');
            $(this).toggleClass('active');
        }, '.map-layer-by-default');
        const unbindDelete = onJQueryEvents(this.element, 'ajax:success', function () {
            $(this).closest('.map-layer-container').remove();
        }, '.map-layer-delete a');
        this.unbind = () => { unbindDefault(); unbindDelete(); };
    }

    disconnect() {
        this.unbind();
    }
}
