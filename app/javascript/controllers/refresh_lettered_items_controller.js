import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Account marking page: (un)masking the lettered items reloads the items to
// mark (Turbo Stream answer of the data-refresh-list-url) (former
// backend/accounts.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => this.refresh());
    }

    disconnect() {
        this.unbind();
    }

    refresh() {
        const $ = window.jQuery;
        const input = $(this.element);
        $('#mark_journal_entry_items tbody').html('');
        $.ajax({
            url: input.data('refresh-list-url'),
            type: 'GET',
            dataType: 'script',
            data: {
                masked: input.is(':checked'),
                period: input.data('period'),
                started_on: input.data('started-on'),
                stopped_on: input.data('stopped-on'),
            },
        });
    }
}
