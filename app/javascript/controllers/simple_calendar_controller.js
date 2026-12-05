import { Controller } from '@hotwired/stimulus';

// Month calendars (data-simple-calendar): previous and next month links
// reload the calendar in place, as remote links handled by jquery_ujs
// (former simple_calendar.js)
export default class extends Controller {
    remotize(event) {
        const link = event.target.closest('a.previous-month, a.next-month');
        if (!link || !this.element.contains(link)) return;
        link.setAttribute('data-remote', 'true');
        link.setAttribute('data-method', 'get');
        link.setAttribute('data-update', `#${this.element.id}`);
        link.setAttribute('data-update-mode', 'closest');
    }
}
