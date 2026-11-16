import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Purchase affair check box of a new outgoing payment list: selects the
// affair and updates the total of its supplier (former
// backend/outgoing_payment_lists.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const checkbox = $(this.element);
        const affair = checkbox.closest('[data-outgoing-payment-purchase-affair]');
        const selection = affair.find('[data-outgoing-payment-purchase-affair-selection]');
        const amount = affair.find('[data-outgoing-payment-purchase-affair-amount]').data('outgoing-payment-purchase-affair-amount');
        if (checkbox.prop('checked')) {
            selection.val(affair.data('outgoing-payment-purchase-affair'));
            checkbox.data('outgoing-payment-selected-amount', amount);
        } else {
            selection.val('');
            checkbox.data('outgoing-payment-selected-amount', 0);
        }
        const third = checkbox.closest('[data-outgoing-payment-third]');
        const total = third.find('[data-outgoing-payment-total]');
        total.removeClass('error');
        let sum = 0.0;
        third.find('[data-outgoing-payment-selected-amount]').each(function () {
            sum += parseFloat($(this).data('outgoing-payment-selected-amount'));
        });
        total.text(window.calcul.toCurrency(sum.toFixed(2)));
        if (sum < 0) total.addClass('error');
    }
}
