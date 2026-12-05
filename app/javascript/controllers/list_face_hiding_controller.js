import { Controller } from '@hotwired/stimulus';
import { hide } from 'lib/dom';
import { onPageLoad } from 'lib/page_load';

// Toolbar buttons marked with data-hide-on-list are hidden when the list face
// of the page is active (former backend/animals.js)
export default class extends Controller {
    connect() {
        this.cancel = onPageLoad(() => {
            const list = document.querySelector('[data-janus-href="list"]');
            if (list && list.classList.contains('active')) hide(document.querySelectorAll('[data-hide-on-list]'));
        });
    }

    disconnect() {
        this.cancel();
    }
}
