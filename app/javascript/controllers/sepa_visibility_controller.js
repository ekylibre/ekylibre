import { Controller } from '@hotwired/stimulus';
import { hide, query, toggle } from 'lib/dom';
import http from 'lib/http';

// Payment mode select hiding an element (data-trigger-visibility) when the
// selected mode is a SEPA one (former form/toggle.js)
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        this.element.addEventListener('change', this.update);
        this.update();
    }

    disconnect() {
        this.element.removeEventListener('change', this.update);
    }

    update() {
        const id = this.element.value;
        const affected = query(this.element.dataset.triggerVisibility);
        if (!id) {
            hide(affected);
            return;
        }
        const url = window.location.origin + this.element.dataset.triggerVisibilityUrl.replace(/:id/, id);
        http.get(url).then(({ data }) => toggle(affected, !data.sepa));
    }
}
