import { Controller } from '@hotwired/stimulus';

// Company form: asks for a confirmation (data-confirm-account-digits) before
// submitting a changed number of digits of account numbers (former
// backend/company.js)
export default class extends Controller {
    connect() {
        this.initialDigits = this.digits();
    }

    confirm(event) {
        if (!event.target.matches('input[type="submit"]')) return;
        if (this.digits() !== this.initialDigits && !window.confirm(this.element.dataset.confirmAccountDigits)) {
            event.preventDefault();
        }
    }

    digits() {
        const input = document.getElementById('preferences_account_number_digits_value');
        return parseInt(input ? input.value : undefined, 10);
    }
}
