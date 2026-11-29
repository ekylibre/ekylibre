import { Controller } from '@hotwired/stimulus';
import { handleRemote } from 'lib/ujs';
import { query } from 'lib/dom';

// Field refreshing its dependent elements (data-dependents selector) when it
// changes: each dependent is reloaded as a remote element (lib/ujs) from its
// data-refresh or data-refresh-url URL (former form/dependents.js)
export default class extends Controller {
    connect() {
        // keypress compensates for changes made with the keyboard on selects
        this.events = this.element.tagName === 'SELECT' ? ['change', 'emulated:change', 'selector:change', 'keypress'] : ['change', 'emulated:change', 'selector:change'];
        this.refresh = this.refresh.bind(this);
        this.events.forEach((name) => this.element.addEventListener(name, this.refresh));
    }

    disconnect() {
        this.events.forEach((name) => this.element.removeEventListener(name, this.refresh));
    }

    refresh() {
        if (this.element.value === null || this.element.value === undefined) return false;
        query(this.element.dataset.dependents).forEach((dependent) => {
            if (dependent.getAttribute('href') == null) {
                if (dependent.dataset.refresh != null) {
                    dependent.setAttribute('href', dependent.dataset.refresh);
                } else if (dependent.dataset.refreshUrl != null) {
                    dependent.setAttribute('href', dependent.dataset.refreshUrl);
                }
            }
            if (!dependent.getAttribute('data-update')) dependent.setAttribute('data-update', 'self');
            handleRemote(dependent);
        });
        return true;
    }
}
