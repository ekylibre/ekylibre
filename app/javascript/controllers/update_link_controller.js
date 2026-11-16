import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Link whose URL takes the value of the fields matching data-update-link-with,
// as a parameter named after them (former form/links.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(document, 'change', (event) => this.update(event.currentTarget), this.element.dataset.updateLinkWith);
    }

    disconnect() {
        this.unbind();
    }

    update(input) {
        let url = this.element.getAttribute('href');
        const id = input.getAttribute('name');
        const value = window.jQuery(input).val();
        const regExp = new RegExp(`(\\?|\\&)(${id})\\=([^&]+)`);
        if (url.match(regExp)) {
            url = url.replace(regExp, `$1$2=${value}`);
        } else {
            url += url.indexOf('?') < 0 ? '?' : '&';
            url += `${id}=${value}`;
        }
        this.element.setAttribute('href', url);
    }
}
