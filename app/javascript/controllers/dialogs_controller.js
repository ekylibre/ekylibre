import { Controller } from '@hotwired/stimulus';
import { submitDialogForm } from 'lib/dialog';
import { onDocumentEvents } from 'lib/document_events';

// Global controller (on the layout body): forms of the AJAX dialogs
// (lib/dialog) are submitted with AJAX (former form/dialog.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['submit', '.ajax-dialog form[data-dialog]', (event) => submitDialogForm($(event.currentTarget))],
        ]);
    }

    disconnect() {
        this.unbind();
    }
}
