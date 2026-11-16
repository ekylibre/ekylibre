import { Controller } from '@hotwired/stimulus';

// "Notify accountant" action of the financial year exchanges lists: opens the
// notification dialog of the exchange of the row (former
// backend/financial_year_exchanges.js)
export default class extends Controller {
    open(event) {
        event.preventDefault();
        const exchangeId = window.jQuery(event.target).parents('tr').data('id');
        window.ekylibre.Dialog.open(`/backend/financial-year-exchanges/${exchangeId}/notify_accountant_modal`);
    }
}
