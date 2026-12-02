import { Controller } from '@hotwired/stimulus';

// Numeric fields of forms (SimpleForm numeric inputs, rendered as text inputs):
// - the decimal comma is accepted and other characters are removed (formerly an
//   inline oninput handler);
// - arrow keys increment or decrement the value (former form/numeric.js).
export default class extends Controller {
    connect() {
        this.normalize = this.normalize.bind(this);
        this.element.addEventListener('input', this.normalize);
    }

    disconnect() {
        this.element.removeEventListener('input', this.normalize);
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
