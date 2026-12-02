import { Controller } from '@hotwired/stimulus';
import { submitDialogForm } from 'lib/dialog';
import { on } from 'lib/dom';

// Global controller (on the layout body): forms of the AJAX dialogs
// (lib/dialog) are submitted with AJAX (former form/dialog.js)
export default class extends Controller {
    connect() {
        this.unbind = on(document, 'submit', '.ajax-dialog form[data-dialog]', (event, form) => {
            event.preventDefault();
            submitDialogForm(form);
        });
    }

    disconnect() {
        this.unbind();
    }
}
