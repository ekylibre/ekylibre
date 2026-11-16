import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Check boxes masking the lettered items (data-mask-lettered-items) or the
// draft items (data-mask-draft-items) of a list: the choice is saved to the
// data-preference-url, and the page is reloaded when it changes (former
// backend/accounts.js and backend/general_ledger.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => this.toggle(true));
        this.toggle(false);
    }

    disconnect() {
        this.unbind();
    }

    toggle(changed) {
        const $ = window.jQuery;
        const input = $(this.element);
        const lettered = input.data('mask-lettered-items');
        const list = $(lettered || input.data('mask-draft-items'));
        list.find(lettered ? '.lettered-item' : '.draft-item').toggle(!input.is(':checked'));
        $.ajax({
            url: input.data('preference-url'),
            type: 'PATCH',
            data: { masked: input.is(':checked') },
            success() {
                if (changed) window.location.reload();
            },
        });
    }
}
