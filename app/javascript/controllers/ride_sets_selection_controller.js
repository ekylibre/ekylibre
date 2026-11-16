import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// "Delete selected ride sets" link (Samsys synchronization): enabled when ride
// sets are checked in #ride_sets-list, with their IDs in its URL (former
// backend/ride_sets.js)
export default class extends Controller {
    connect() {
        this.url = this.element.href;
        this.unbind = onJQueryEvents(document, 'change', () => {
            window.setTimeout(() => this.update(), 300);
        }, '#ride_sets-list input[data-list-selector]');
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const ids = [...document.querySelectorAll('#ride_sets-list input[data-list-selector]')]
            .filter((input) => input.checked && input.dataset.listSelector !== 'all')
            .map((input) => input.dataset.listSelector);
        this.element.classList.toggle('disabled', !ids.length);
        const url = new URL(this.url);
        ids.forEach((id) => url.searchParams.append('ride_set_ids[]', id));
        this.element.setAttribute('href', url);
    }
}
