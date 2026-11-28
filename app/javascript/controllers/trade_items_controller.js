import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { compute, updateValues } from 'lib/trade';

// Items of sales, purchases and credits (data-trade-item gives the kind),
// on the whole page as items are inserted and filled at once: amounts are
// computed from the changed component, and the fields are filled from the
// details of the chosen variant (former backend/trade.js and
// backend/purchase_process/forms.js)
const DECIMALS = { amount: 2, pretax_amount: 2, unit_pretax_amount: 4 };

// Truncates the decimals of the value beyond the given digits
function stripDecimals(input, digits) {
    const [integer, decimals] = input.value.split('.');
    if (decimals != null && decimals.length > digits) {
        const value = parseFloat(`${integer}.${decimals.substring(0, digits)}`);
        if (value) input.value = value;
    }
}

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbinds = [
            onJQueryEvents(this.element, 'keyup', (event) => {
                const digits = DECIMALS[$(event.currentTarget).data('trade-component')];
                if (digits) stripDecimals(event.currentTarget, digits);
            }, '[data-trade-component=amount], [data-trade-component=pretax_amount], [data-trade-component=unit_pretax_amount]'),
            onJQueryEvents(this.element, 'keyup change', (event) => {
                const item = $(event.currentTarget).closest('*[data-trade-item]');
                compute(item.data('trade-item'), item, $(event.currentTarget));
            }, 'form *[data-trade-item] *[data-trade-component]'),
            onJQueryEvents(this.element, 'change', (event) => {
                $(event.currentTarget).closest('*[data-trade-item]').find('*[data-compute-from-updater]').val($(event.currentTarget).data('compute-from'));
            }, '*[data-compute-from]'),
            onJQueryEvents(this.element, 'selector:change', (event, _value, isInitialization) => {
                updateValues($(event.currentTarget), isInitialization);
            }, '*[data-variant-of-deal-item]'),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
