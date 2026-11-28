import { Controller } from '@hotwired/stimulus';
import { onPageLoad } from 'lib/page_load';

// Toolbar buttons marked with data-hide-on-list are hidden when the list face
// of the page is active (former backend/animals.js)
export default class extends Controller {
    connect() {
        this.cancel = onPageLoad(() => {
            const $ = window.jQuery;
            if ($('[data-janus-href="list"]').hasClass('active')) $('[data-hide-on-list]').hide();
        });
    }

    disconnect() {
        this.cancel();
    }
}
