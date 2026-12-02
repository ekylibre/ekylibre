import { Controller } from '@hotwired/stimulus';
import { show } from 'lib/dom';
import http from 'lib/http';

// Total label of the items list of a sale: the hidden base unit amount column
// (.default-unit-amount) is shown when an item has a conditioning with a
// coefficient (former backend/sale.js)
export default class extends Controller {
    static values = { url: String };

    connect() {
        if (!document.querySelector('.default-unit-amount')) return;
        http.get(this.urlValue).then(({ data: presence }) => {
            if (!presence) return;
            show(document.querySelectorAll('.default-unit-amount'));
            this.element.setAttribute('colspan', parseInt(this.element.getAttribute('colspan'), 10) + 1);
        });
    }
}
