import { Controller } from '@hotwired/stimulus';
import { slideDown, slideUp } from 'lib/dom';

// Early re-entry check box of the intervention form: shows the PPE and
// reason block, which is emptied when unchecked (former
// backend/interventions_phyto_register.js)
export default class extends Controller {
    connect() {
        this.toggle = this.toggle.bind(this);
        this.element.addEventListener('change', this.toggle);
    }

    disconnect() {
        this.element.removeEventListener('change', this.toggle);
    }

    toggle() {
        const details = document.getElementById('early-reentry-details');
        if (!details) return;
        if (this.element.checked) {
            slideDown(details, 150);
        } else {
            slideUp(details, 150);
            details.querySelectorAll('textarea').forEach((textarea) => { textarea.value = ''; });
        }
    }
}
