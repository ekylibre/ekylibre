import { Controller } from '@hotwired/stimulus';
import { selectorFor } from 'lib/selector';
import http from 'lib/http';

// Nature selector of the product nature variant form: the variety select
// offers the varieties compatible with the chosen nature (former
// backend/product_natures.js)
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        this.element.addEventListener('selector:change', this.update);
    }

    disconnect() {
        this.element.removeEventListener('selector:change', this.update);
    }

    update() {
        const id = selectorFor(this.element).value();
        http.get(`/backend/product_natures/${id}/compatible_varieties`).then(({ data }) => {
            const select = document.querySelector('select#product_nature_variant_variety');
            if (!select) return;
            select.querySelectorAll('option').forEach((option) => option.remove());
            select.append(...data.data.map((variety) => new Option(variety.human_name, variety.name)));
        });
    }
}
