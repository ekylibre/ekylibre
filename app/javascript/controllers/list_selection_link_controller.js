import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Link acting on the rows checked in the list of the page: its <param> URL
// parameter (data-list-selection-link-param-value) gets their IDs, and it is
// disabled while no row is checked (former backend/incoming_harvests.js)
export default class extends Controller {
    static values = { param: String };

    connect() {
        this.unbind = onJQueryEvents(document, 'change', () => this.update(), 'input[data-list-selector]');
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const selected = $('input[data-list-selector]:checked').filter(function () {
            return /\d/.test($(this).data('list-selector'));
        });
        const ids = selected.map(function () { return $(this).data('list-selector'); }).toArray();
        if (ids.length > 0) {
            const regExp = new RegExp(`${this.paramValue}=(\\d|,)+`);
            $(this.element).prop('href', $(this.element).attr('href').replace(regExp, `${this.paramValue}=${ids.join(',')}`));
        }
        $(this.element).toggleClass('disabled', selected.length === 0);
    }
}
