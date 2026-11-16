import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Import forms: link downloading the template file of the selected import
// nature, hidden when there is none (former exchanger_template_files.js)
export default class extends Controller {
    connect() {
        this.select = this.element.closest('form')?.querySelector('select#import_nature');
        this.unbind = this.select ? onJQueryEvents(this.select, 'change', () => this.update()) : () => {};
        this.update();
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const link = $(this.element);
        const selected = $(this.select).children('option:selected');
        if (selected.data('template-present')) {
            link.attr('href', `/backend/exchanger_template_files/${selected.val()}`);
            link.show();
        } else {
            link.hide();
        }
    }
}
