import { Controller } from '@hotwired/stimulus';
import { data, hide, on, show } from 'lib/dom';
import http from 'lib/http';

// Items table of the sale form: the base unit amount column (.unitary-quantity)
// is shown when an item has a conditioning with a coefficient, and the base
// unit amount follows the unit pretax amount (former backend/sale.js)
const UNIT_AMOUNT = '.sale_items_unit_pretax_amount > input';

export default class extends Controller {
    connect() {
        this.unbinds = [
            on(this.element, 'selector:change', '.sale_items_conditioning_unit > .selector > .selector-value', (_event, input) => this.conditioningChanged(input)),
            on(this.element, 'cocoon:after-insert', () => {
                if (this.withCoefficient()) show(this.all('.unitary-quantity'));
            }),
            on(this.element, 'cocoon:after-remove', () => {
                if (this.withCoefficient()) return;
                hide(this.all('.unitary-quantity'));
                this.all('.total-label').forEach((total) => {
                    if (total.dataset.colspan == 'updated') {
                        total.setAttribute('colspan', parseInt(total.getAttribute('colspan'), 10) - 1);
                        total.dataset.colspan = 'basic';
                    }
                });
            }),
            on(this.element, 'input unit-value:change', UNIT_AMOUNT, (_event, input) => {
                const unitAmount = (input.value / data(input, 'coeff')).toFixed(2);
                const item = input.closest('.nested-fields');
                if (item) item.querySelectorAll('.unitary-quantity > .sale_items_base_unit_amount > input').forEach((base) => { base.value = unitAmount; });
            }),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    all(selector) {
        return [...this.element.querySelectorAll(selector)];
    }

    withCoefficient() {
        return this.all(UNIT_AMOUNT).some((input) => ![undefined, 1].includes(data(input, 'coeff')));
    }

    conditioningChanged(input) {
        http.get('/backend/sales/conditioning_ratio', { params: { id: input.value } }).then(({ data: ratio }) => {
            let coeff = 1;
            if (ratio.coeff && ratio.coeff != 1) {
                coeff = ratio.coeff;
                show(this.all('.unitary-quantity'));
                this.all('.total-label').forEach((total) => {
                    if (total.dataset.colspan == 'basic') {
                        total.setAttribute('colspan', parseInt(total.getAttribute('colspan'), 10) + 1);
                        total.dataset.colspan = 'updated';
                    }
                });
            }
            const item = input.closest('.nested-fields');
            if (item) item.querySelectorAll(UNIT_AMOUNT).forEach((amount) => { amount.dataset.coeff = coeff; });
        });
    }
}
