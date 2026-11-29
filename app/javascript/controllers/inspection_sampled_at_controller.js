import { Controller } from '@hotwired/stimulus';
import { dispatchSelector } from 'lib/selector';

// Sampling date of the inspection form: the plants offered by the product
// selector are the ones available at this date (former backend/inspections.js)
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        ['keyup', 'change', 'dp.change'].forEach((name) => this.element.addEventListener(name, this.update));
    }

    disconnect() {
        ['keyup', 'change', 'dp.change'].forEach((name) => this.element.removeEventListener(name, this.update));
    }

    update() {
        const unrollRegex = /(unroll\?.*scope.*availables([^&]*)at[^=]*)=([^&]*)/;
        document.querySelectorAll('.inspection_product input.selector-search').forEach((unroll) => {
            unroll.setAttribute('data-selector', unroll.getAttribute('data-selector').replace(unrollRegex, `$1=${this.element.value}`));
            dispatchSelector(unroll, 'selector:set');
        });
    }
}
