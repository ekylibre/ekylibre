import { Controller } from '@hotwired/stimulus';
import { Modal } from 'lib/ekylibre_modal';
import http from 'lib/http';

// FEC compliance error icons of the draft journal: shows the errors of the
// entry for the icon category in a modal (former backend/draft_journals.js)
export default class extends Controller {
    show(event) {
        const row = event.target.closest('tr');
        const params = { entry_id: row ? row.dataset.entryId : undefined, category: event.target.dataset.category };
        http.get('draft_journal/fec_compliance_errors', { params, headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
            const modal = new Modal('#fec-compliance-errors');
            modal.setContent(data).then(() => modal.show());
        });
    }
}
