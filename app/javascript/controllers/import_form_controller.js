import { Controller } from '@hotwired/stimulus';
import { hide, on, query, toggle } from 'lib/dom';

// Import forms of the new import page: choosing a nature shows the file
// upload part, the cancel button hides it again and resets the nature, the
// page scroll being kept (former backend/imports.js)
export default class extends Controller {
    connect() {
        const form = this.element;
        const keepScroll = (callback) => {
            const core = document.getElementById('core');
            const position = core ? core.scrollTop : 0;
            callback();
            if (core) core.scrollTop = position;
        };
        const unbindNature = on(form, 'change', 'select#import_nature', (_event, select) => {
            keepScroll(() => toggle(form.querySelectorAll('.import-file-upload'), !!select.value));
        });
        const unbindCancel = on(form, 'click', 'button.btn[data-hide-content]', (event, button) => {
            event.preventDefault();
            keepScroll(() => hide(query(button.dataset.hideContent, form)));
            form.querySelectorAll('select#import_nature').forEach((select) => { select.selectedIndex = 0; });
        });
        this.unbind = () => { unbindNature(); unbindCancel(); };
    }

    disconnect() {
        this.unbind();
    }
}
