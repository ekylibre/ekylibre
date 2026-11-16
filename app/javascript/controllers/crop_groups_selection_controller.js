import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// New intervention request/record buttons of the crop groups list: enabled
// when crop groups are checked in #crop_groups-list, with their IDs in their
// URLs (former backend/crop_groups/crop_groups_list.js)
const BUTTONS = ['#new-intervention-request-crop-groups', '#new-intervention-record-crop-groups'];

export default class extends Controller {
    connect() {
        this.buttons = BUTTONS.map((selector) => document.querySelector(selector)).filter(Boolean);
        this.urls = this.buttons.map((button) => button.href);
        this.unbind = onJQueryEvents(document, 'change', () => {
            window.setTimeout(() => this.update(), 300);
        }, '#crop_groups-list input[data-list-selector]');
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const ids = [...document.querySelectorAll('#crop_groups-list input[data-list-selector]')]
            .filter((input) => input.checked && input.dataset.listSelector !== 'all')
            .map((input) => input.dataset.listSelector);
        this.buttons.forEach((button, index) => {
            button.classList.toggle('disabled', !ids.length);
            const url = new URL(this.urls[index]);
            ids.forEach((id) => url.searchParams.append('crop_group_ids[]', id));
            button.setAttribute('href', url);
        });
    }
}
