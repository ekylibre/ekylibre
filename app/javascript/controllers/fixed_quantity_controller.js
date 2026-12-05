import { Controller } from '@hotwired/stimulus';
import { dispatch } from 'lib/dom';

// "Fixed asset" check box of trade items: a fixed asset has a quantity of 1
// (former backend/fixed_assets.js)
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        this.element.addEventListener('change', this.update);
    }

    disconnect() {
        this.element.removeEventListener('change', this.update);
    }

    update() {
        const item = this.element.closest('.nested-fields');
        const quantities = item ? item.querySelectorAll("input[data-trade-component='quantity']") : [];
        quantities.forEach((quantity) => {
            quantity.disabled = this.element.checked;
            if (this.element.checked) {
                quantity.value = 1;
                dispatch(quantity, 'change');
            }
        });
    }
}
