import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Workers list: when several workers are checked, shows the button creating a
// worker group with them (former backend/workers.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(document, 'change', () => this.update(), '#workers-list td > input[data-list-selector], #workers-list th.list-selector');
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const checked = $('#workers-list td > input[data-list-selector]:checked').toArray();
        if (checked.length > 1) {
            $(this.element).show();
            const ids = checked.map((element) => element.value);
            $('.create-worker-group-btn').attr('href', `/backend/worker_groups/new?worker_ids=${ids}`);
        } else {
            $(this.element).hide();
        }
    }
}
