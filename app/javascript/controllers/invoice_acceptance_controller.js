import { Controller } from '@hotwired/stimulus';
import { StateBadgeSet } from 'components/state_badge_set';
import http from 'lib/http';

// Checkbox of the purchase invoice page accepting the invoice for payment
// (former backend/purchase_invoices.js)
export default class extends Controller {
    static values = { url: String };

    connect() {
        this.change = this.change.bind(this);
        this.element.addEventListener('click', this.change);
    }

    disconnect() {
        this.element.removeEventListener('click', this.change);
    }

    change(event) {
        const checkbox = event.target.closest('input[type="checkbox"]');
        if (!checkbox) return;
        const title = document.querySelector('.reconciliation-title');
        const reconcile = !!title && title.getAttribute('data-reconcile') === 'true';
        let url = this.urlValue;
        if (checkbox.checked) {
            url += '/put_accepted_state';
        } else {
            url += reconcile ? '/put_reconcile_state' : '/put_to_reconcile_state';
        }
        http.get(url)
            .then(() => new StateBadgeSet('#reconciliation-badges').setState(checkbox.checked ? 'accepted' : 'to-reconcile'))
            .catch(() => {}); // Refused for protected invoices, as before
    }
}
