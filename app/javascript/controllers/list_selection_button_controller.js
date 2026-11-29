import { Controller } from '@hotwired/stimulus';
import { data, on } from 'lib/dom';
import _ from 'lodash';

// Button (a link, or a dropdown of links) acting on the rows checked in the
// list of the page (former backend/shipments.js and
// backend/purchase_process/purchase_orders.js). Its URLs get the IDs of the
// checked rows: in the path ("path" mode: <model>s/<ids>/) or as parameters
// ("prefilled" mode: mode=prefilled&<model>_ids=<ids>). It is enabled when
// rows are checked, all of the same third (data-<third>-id of the rows), with
// the required row data true (data-shippable…) and without excluded row data
// values.
export default class extends Controller {
    static values = { model: String, third: String, mode: String, excluded: Object, required: Array };

    connect() {
        const element = this.element;
        if (element.matches('a')) {
            this.buttons = [element];
        } else {
            const buttons = element.querySelectorAll('button');
            this.buttons = [...(buttons.length ? buttons : element.querySelectorAll('a'))];
        }
        this.links = (element.matches('a') ? [element] : [...element.querySelectorAll('a')]).map((link) => ({ element: link, url: link.href }));
        this.unbind = on(document, 'change', 'input[data-list-selector]', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const selected = [...document.querySelectorAll('input[data-list-selector]:checked')].filter((input) => /\d/.test(input.dataset.listSelector));
        const rows = selected.map((input) => input.closest('tr'));
        const ids = selected.map((input) => data(input, 'listSelector'));
        this.setUrls(ids);
        const thirds = _.uniq(_.compact(rows.map((row) => data(row, `${this.thirdValue}Id`))));
        const excluded = Object.entries(this.excludedValue).some(([key, values]) => rows.some((row) => values.includes(data(row, key))));
        const required = this.requiredValue.every((key) => rows.every((row) => data(row, key) === true));
        this.buttons.forEach((button) => button.classList.toggle('disabled', !(ids.length > 0 && thirds.length === 1 && required && !excluded)));
    }

    setUrls(ids) {
        this.links.forEach(({ element, url }) => {
            if (this.modeValue === 'path') {
                if (ids.length > 0) element.href = url.replace(new RegExp(`${this.modelValue}s/(.*)/`), `${this.modelValue}s/${ids.join(',')}/`);
            } else if (ids.length > 0) {
                element.href = `${url}${url.includes('?') ? '&' : '?'}mode=prefilled&${this.modelValue}_ids=${ids}`;
            } else {
                element.href = url;
            }
        });
    }
}
