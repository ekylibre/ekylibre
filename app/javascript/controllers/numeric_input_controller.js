import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Numeric fields of forms (SimpleForm numeric inputs, rendered as text inputs):
// - the decimal comma is accepted and other characters are removed (formerly an
//   inline oninput handler);
// - arrow keys increment or decrement the value (former form/numeric.js).
export default class extends Controller {
    connect() {
        // input events are also triggered by legacy scripts with jQuery
        // (the former inline handler ran for them too)
        this.unbind = onJQueryEvents(this.element, 'input', () => this.normalize());
    }

    disconnect() {
        this.unbind();
    }

    normalize() {
        let value = this.element.value;
        if (/^\d*[.,]\d*$/.test(value)) {
            value = value.replace(',', '.');
        } else {
            value = value
                .replace(/[^\d.-]/g, '')
                .replace(/\./, 'DOT')
                .replace(/\./g, '')
                .replace(/DOT/, '.');
        }
        this.element.value = value;
    }

    step(event) {
        const current = parseFloat(this.element.value || this.element.getAttribute('placeholder') || 0);
        if (event.key === 'ArrowUp') this.element.value = current + 1;
        if (event.key === 'ArrowDown') this.element.value = current - 1;
    }
}
