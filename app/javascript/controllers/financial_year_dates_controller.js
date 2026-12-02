import { Controller } from '@hotwired/stimulus';
import { toggle } from 'lib/dom';

// Warning shown next to a date field (.apply-fy-date wrapper) when the date is
// out of the current financial year (data-started-on, data-stopped-on)
// (former backend/alert_financial_year.js)
export default class extends Controller {
    connect() {
        const controls = document.querySelector('.apply-fy-date .field-controls');
        if (!controls) return;
        // Moving the element reconnects the controller: move it only once
        if (!controls.contains(this.element)) {
            controls.append(this.element);
            return;
        }
        this.inputs = [...controls.querySelectorAll('input')];
        this.check = this.check.bind(this);
        this.inputs.forEach((input) => input.addEventListener('change', this.check));
        // Scripts changing the date ask for a new check (journal entries)
        this.element.addEventListener('financial-year-dates:check', this.check);
        this.check();
    }

    disconnect() {
        if (!this.inputs) return;
        this.inputs.forEach((input) => input.removeEventListener('change', this.check));
        this.element.removeEventListener('financial-year-dates:check', this.check);
        this.inputs = null;
    }

    check() {
        const current = new Date(this.inputs[0] ? this.inputs[0].value : undefined);
        if (Number.isNaN(current.getTime())) return;
        const started = new Date(this.element.dataset.startedOn);
        const stopped = new Date(this.element.dataset.stoppedOn);
        toggle(this.element, !(started <= current && current <= stopped));
    }
}
