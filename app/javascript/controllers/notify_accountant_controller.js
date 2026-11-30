import { Controller } from '@hotwired/stimulus';
import { openDialog } from 'components/dialog';

// "Notify accountant" action of the financial year exchanges lists: opens the
// notification dialog of the exchange of the row (former
// backend/financial_year_exchanges.js)
export default class extends Controller {
    open(event) {
        event.preventDefault();
        const row = event.target.closest('tr');
        const exchangeId = row ? row.dataset.id : undefined;
        openDialog(`/backend/financial-year-exchanges/${exchangeId}/notify_accountant_modal`);
    }
}
