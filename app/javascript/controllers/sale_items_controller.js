import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Items table of the sale form: the base unit amount column (.unitary-quantity)
// is shown when an item has a conditioning with a coefficient, and the base
// unit amount follows the unit pretax amount (former backend/sale.js)
const UNIT_AMOUNT = '.sale_items_unit_pretax_amount > input';

export default class extends Controller {
    connect() {
        this.unbinds = [
            onJQueryEvents(this.element, 'selector:change', (event) => this.conditioningChanged(event.currentTarget), '.sale_items_conditioning_unit > .selector > .selector-value'),
            onJQueryEvents(this.element, 'cocoon:after-insert', () => {
                if (this.withCoefficient()) this.$('.unitary-quantity').show();
            }),
            onJQueryEvents(this.element, 'cocoon:after-remove', () => {
                if (this.withCoefficient()) return;
                this.$('.unitary-quantity').hide();
                const total = this.$('.total-label');
                if (total.data('colspan') == 'updated') {
                    total.attr('colspan', parseInt(total.attr('colspan'), 10) - 1);
                    total.data('colspan', 'basic');
                }
            }),
            onJQueryEvents(this.element, 'input unit-value:change', (event) => {
                const input = window.jQuery(event.currentTarget);
                const unitAmount = (input.val() / input.data().coeff).toFixed(2);
                input.closest('.nested-fields').find('.unitary-quantity > .sale_items_base_unit_amount > input').val(unitAmount);
            }, UNIT_AMOUNT),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    $(selector) {
        return window.jQuery(this.element).find(selector);
    }

    withCoefficient() {
        const $ = window.jQuery;
        return this.$(UNIT_AMOUNT).toArray().some((input) => ![undefined, 1].includes($(input).data().coeff));
    }

    conditioningChanged(input) {
        const $ = window.jQuery;
        $.ajax('/backend/sales/conditioning_ratio', {
            type: 'get',
            dataType: 'json',
            data: { id: input.value },
            success: (data) => {
                let coeff = 1;
                if (data.coeff && data.coeff != 1) {
                    coeff = data.coeff;
                    this.$('.unitary-quantity').show();
                    const total = this.$('.total-label');
                    if (total.data('colspan') == 'basic') {
                        total.attr('colspan', parseInt(total.attr('colspan'), 10) + 1);
                        total.data('colspan', 'updated');
                    }
                }
                $(input).closest('.nested-fields').find(UNIT_AMOUNT).data('coeff', coeff);
            },
        });
    }
}
