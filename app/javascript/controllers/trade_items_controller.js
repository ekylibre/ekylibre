import { Controller } from '@hotwired/stimulus';
import { compute, updateValues } from 'lib/trade';
import { selectorDetail } from 'lib/selector';
import { on } from 'lib/dom';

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
        this.unbinds = [
            on(this.element, 'keyup', '[data-trade-component=amount], [data-trade-component=pretax_amount], [data-trade-component=unit_pretax_amount]', (_event, input) => {
                const digits = DECIMALS[input.dataset.tradeComponent];
                if (digits) stripDecimals(input, digits);
            }),
            on(this.element, 'keyup change', 'form *[data-trade-item] *[data-trade-component]', (_event, component) => {
                const item = component.closest('*[data-trade-item]');
                compute(item.dataset.tradeItem, item, component);
            }),
            on(this.element, 'change', '*[data-compute-from]', (_event, element) => {
                const item = element.closest('*[data-trade-item]');
                if (item) item.querySelectorAll('*[data-compute-from-updater]').forEach((updater) => { updater.value = element.dataset.computeFrom; });
            }),
            on(this.element, 'selector:change', '*[data-variant-of-deal-item]', (event, element) => updateValues(element, selectorDetail(event).wasInitializing)),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
