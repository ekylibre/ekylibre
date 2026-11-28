import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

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
        const $ = window.jQuery;
        const element = $(this.element);
        if (element.is('a')) {
            this.button = element;
        } else {
            this.button = element.find('button').length ? element.find('button') : element.find('a');
        }
        this.links = (element.is('a') ? element : element.find('a')).map(function () {
            return { element: $(this), url: $(this).prop('href') };
        }).toArray();
        this.unbind = onJQueryEvents(document, 'change', () => this.update(), 'input[data-list-selector]');
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const selected = $('input[data-list-selector]:checked').filter(function () {
            return /\d/.test($(this).data('list-selector'));
        });
        const rows = selected.map(function () { return $(this).closest('tr'); }).toArray();
        const ids = selected.map(function () { return $(this).data('list-selector'); }).toArray();
        this.setUrls(ids);
        const thirds = window._.uniq(window._.compact(rows.map((row) => row.data(`${this.thirdValue}Id`))));
        const excluded = Object.entries(this.excludedValue).some(([key, values]) => rows.some((row) => values.includes(row.data(key))));
        const required = this.requiredValue.every((key) => rows.every((row) => row.data(key) === true));
        this.button.toggleClass('disabled', !(ids.length > 0 && thirds.length === 1 && required && !excluded));
    }

    setUrls(ids) {
        this.links.forEach(({ element, url }) => {
            if (this.modeValue === 'path') {
                if (ids.length > 0) element.prop('href', url.replace(new RegExp(`${this.modelValue}s/(.*)/`), `${this.modelValue}s/${ids.join(',')}/`));
            } else if (ids.length > 0) {
                element.prop('href', `${url}${url.includes('?') ? '&' : '?'}mode=prefilled&${this.modelValue}_ids=${ids}`);
            } else {
                element.prop('href', url);
            }
        });
    }
}
