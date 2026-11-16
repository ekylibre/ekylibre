import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Field submitting its form when changed (general ledger selector, former
// backend/general_ledger.js); the form is submitted with jQuery so that its
// submit handlers run
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => window.jQuery(this.element).closest('form').submit());
    }

    disconnect() {
        this.unbind();
    }
}
