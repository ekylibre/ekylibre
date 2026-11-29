import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Warning shown next to a date field (.apply-fy-date wrapper) when the date is
// out of the current financial year (data-started-on, data-stopped-on)
// (former backend/alert_financial_year.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const controls = $('.apply-fy-date .field-controls');
        if (!controls.length) return;
        // Moving the element reconnects the controller: move it only once
        if (!controls.has(this.element).length) {
            controls.append(this.element);
            return;
        }
        this.input = controls.find('input');
        const unbindDate = onJQueryEvents(this.input.toArray(), 'dp.change', (event) => this.check(event.date));
        // Scripts changing the date ask for a new check (journal entries)
        const unbindCheck = onJQueryEvents(this.element, 'financial-year-dates:check', () => this.check());
        this.unbind = () => { unbindDate(); unbindCheck(); };
        this.check();
    }

    disconnect() {
        if (this.unbind) this.unbind();
        this.unbind = null;
    }

    check(date) {
        const $ = window.jQuery;
        const current = new Date(date || this.input.val());
        if (isNaN(current)) return;
        const started = new Date($(this.element).data('startedOn'));
        const stopped = new Date($(this.element).data('stoppedOn'));
        $(this.element).toggle(!(started <= current && current <= stopped));
    }
}
