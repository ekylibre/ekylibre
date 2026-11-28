import { Controller } from '@hotwired/stimulus';
import { submitDialogForm } from 'lib/dialog';
import { onDocumentEvents } from 'lib/document_events';

// Global controller (on the layout body): forms of the AJAX dialogs are
// submitted with AJAX and dialogs stay over the Bootstrap modals (former
// form/dialog.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['submit', '.ajax-dialog form[data-dialog]', (event) => submitDialogForm($(event.currentTarget))],
            ['dialog:show', '.dialog', (event) => {
                if ($('.modal').length) $(event.currentTarget).parent().css('z-index', '1050');
            }],
        ]);
    }

    disconnect() {
        this.unbind();
    }
}
