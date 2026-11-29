import { Controller } from '@hotwired/stimulus';
import { turboStream } from 'lib/http';

// Account marking page: (un)masking the lettered items reloads the items to
// mark (Turbo Stream answer of the data-refresh-list-url) (former
// backend/accounts.js)
export default class extends Controller {
    connect() {
        this.refresh = this.refresh.bind(this);
        this.element.addEventListener('change', this.refresh);
    }

    disconnect() {
        this.element.removeEventListener('change', this.refresh);
    }

    refresh() {
        const { refreshListUrl, period, startedOn, stoppedOn } = this.element.dataset;
        document.querySelectorAll('#mark_journal_entry_items tbody').forEach((body) => { body.innerHTML = ''; });
        const params = { masked: this.element.checked, period, started_on: startedOn, stopped_on: stoppedOn };
        turboStream(refreshListUrl, { params });
    }
}
