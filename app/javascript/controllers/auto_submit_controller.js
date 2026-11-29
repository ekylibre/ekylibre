import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';

// Field submitting its form when changed (general ledger selector, former
// backend/general_ledger.js); the form is submitted with its submit event so
// that its handlers (lib/ujs) run
export default class extends Controller {
    connect() {
        this.unbind = on(this.element, 'change', () => this.element.closest('form')?.requestSubmit());
    }

    disconnect() {
        this.unbind();
    }
}
