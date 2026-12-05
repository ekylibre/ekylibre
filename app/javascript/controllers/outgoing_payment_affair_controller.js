import { Controller } from '@hotwired/stimulus';
import { toCurrency } from 'lib/calcul';

// Purchase affair check box of a new outgoing payment list: selects the
// affair and updates the total of its supplier (former
// backend/outgoing_payment_lists.js)
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        this.element.addEventListener('change', this.update);
    }

    disconnect() {
        this.element.removeEventListener('change', this.update);
    }

    update() {
        const checkbox = this.element;
        const affair = checkbox.closest('[data-outgoing-payment-purchase-affair]');
        const selection = affair.querySelector('[data-outgoing-payment-purchase-affair-selection]');
        const amount = affair.querySelector('[data-outgoing-payment-purchase-affair-amount]').dataset.outgoingPaymentPurchaseAffairAmount;
        if (checkbox.checked) {
            selection.value = affair.dataset.outgoingPaymentPurchaseAffair;
            checkbox.dataset.outgoingPaymentSelectedAmount = amount;
        } else {
            selection.value = '';
            checkbox.dataset.outgoingPaymentSelectedAmount = 0;
        }
        const third = checkbox.closest('[data-outgoing-payment-third]');
        const total = third.querySelector('[data-outgoing-payment-total]');
        total.classList.remove('error');
        const sum = [...third.querySelectorAll('[data-outgoing-payment-selected-amount]')]
            .reduce((result, element) => result + parseFloat(element.dataset.outgoingPaymentSelectedAmount), 0.0);
        total.textContent = toCurrency(sum.toFixed(2));
        if (sum < 0) total.classList.add('error');
    }
}
