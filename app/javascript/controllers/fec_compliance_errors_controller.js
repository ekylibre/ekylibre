import { Controller } from '@hotwired/stimulus';
import { Modal } from 'lib/ekylibre_modal';

// FEC compliance error icons of the draft journal: shows the errors of the
// entry for the icon category in a modal (former backend/draft_journals.js)
export default class extends Controller {
    show(event) {
        const $ = window.jQuery;
        const entryId = $(event.target).parents('tr').data('entryId');
        const category = $(event.target).data('category');
        $.get({
            url: 'draft_journal/fec_compliance_errors',
            data: { entry_id: entryId, category },
            success(data) {
                const modal = new Modal('#fec-compliance-errors');
                modal.removeModalContent();
                modal.getModalContent().append(data);
                modal.getModal().modal('show');
            },
        });
    }
}
