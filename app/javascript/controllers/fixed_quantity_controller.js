import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// "Fixed asset" check box of trade items: a fixed asset has a quantity of 1
// (former backend/fixed_assets.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const quantity = $(this.element).closest('.nested-fields').find("input[data-trade-component='quantity']");
        if (this.element.checked) {
            quantity.prop('disabled', true);
            quantity.val(1);
            quantity.trigger('change');
        } else {
            quantity.prop('disabled', false);
        }
    }
}
