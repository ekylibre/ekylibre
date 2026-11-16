import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// New deposit form: the create button shows the number of selected payments
// of the depositable payments list (former backend/deposit.js)
export default class extends Controller {
    connect() {
        this.form = this.element.closest('form#new_deposit');
        if (!this.form) return;
        this.button = this.form.querySelector('input.primary');
        this.buttonValue = this.button.value;
        this.update();
        // Checks of the list (also after list page changes, triggered with jQuery)
        this.unbind = [
            onJQueryEvents(this.form, 'change', () => this.update(), 'input#deposit_payment_ids_'),
            onJQueryEvents(document, 'list:page:change', () => this.update()),
        ];
    }

    disconnect() {
        if (this.unbind) this.unbind.forEach((unbind) => unbind());
    }

    update() {
        const selected = [...this.form.querySelectorAll('input#deposit_payment_ids_')].filter((input) => input.checked);
        this.button.value = `${this.buttonValue} (${selected.length})`;
    }
}
