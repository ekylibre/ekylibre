import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Nested associations with a minimum (data-association-insertion-minimum: no
// remove links at the minimum) and/or a maximum
// (data-association-insertion-maximum: no add links at the maximum) number
// of items (former cocoon_ext.js)
export default class extends Controller {
    connect() {
        // cocoon triggers its events with jQuery
        this.unbind = onJQueryEvents(this.element, 'cocoon:after-remove cocoon:after-insert', () => this.update());
        this.update();
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const item = $(this.element);
        const minimum = item.data('association-insertion-minimum');
        const maximum = item.data('association-insertion-maximum');
        if (minimum !== undefined) {
            item.find('> .nested-fields .nested-remove').toggle(item.find('.nested-fields').length > minimum);
        }
        if (maximum !== undefined) {
            item.find('> .links').toggle(item.children('.nested-fields').length < maximum);
        }
    }
}
