import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Early re-entry check box of the intervention form: shows the PPE and
// reason block, which is emptied when unchecked (former
// backend/interventions_phyto_register.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => this.toggle());
    }

    disconnect() {
        this.unbind();
    }

    toggle() {
        const details = window.jQuery('#early-reentry-details');
        if (this.element.checked) {
            details.slideDown(150);
        } else {
            details.slideUp(150);
            details.find('textarea').val('');
        }
    }
}
