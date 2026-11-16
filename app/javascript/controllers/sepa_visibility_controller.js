import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Payment mode select hiding an element (data-trigger-visibility) when the
// selected mode is a SEPA one (former form/toggle.js)
export default class extends Controller {
    connect() {
        // change events may be triggered by legacy scripts with jQuery
        this.unbind = onJQueryEvents(this.element, 'change', () => this.update());
        this.update();
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const id = this.element.value;
        const affected = this.element.dataset.triggerVisibility;
        if (!id) {
            $(affected).hide();
            return;
        }
        const url = window.location.origin + this.element.dataset.triggerVisibilityUrl.replace(/:id/, id);
        $.getJSON(url, (data) => $(affected).toggle(!data.sepa));
    }
}
