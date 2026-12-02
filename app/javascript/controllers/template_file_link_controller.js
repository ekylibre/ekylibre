import { Controller } from '@hotwired/stimulus';
import { hide, show } from 'lib/dom';

// Import forms: link downloading the template file of the selected import
// nature, hidden when there is none (former exchanger_template_files.js)
export default class extends Controller {
    connect() {
        this.select = this.element.closest('form')?.querySelector('select#import_nature');
        this.update = this.update.bind(this);
        if (this.select) this.select.addEventListener('change', this.update);
        this.update();
    }

    disconnect() {
        if (this.select) this.select.removeEventListener('change', this.update);
    }

    update() {
        const selected = this.select ? this.select.selectedOptions[0] : null;
        if (selected && selected.dataset.templatePresent === 'true') {
            this.element.setAttribute('href', `/backend/exchanger_template_files/${selected.value}`);
            show(this.element);
        } else {
            hide(this.element);
        }
    }
}
