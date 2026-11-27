import { Controller } from '@hotwired/stimulus';

// Total label of the items list of a sale: the hidden base unit amount column
// (.default-unit-amount) is shown when an item has a conditioning with a
// coefficient (former backend/sale.js)
export default class extends Controller {
    static values = { url: String };

    connect() {
        const $ = window.jQuery;
        if (!$('.default-unit-amount').length) return;
        $.ajax(this.urlValue, {
            type: 'get',
            dataType: 'json',
            success: (presence) => {
                if (!presence) return;
                $('.default-unit-amount').show();
                const label = $(this.element);
                label.attr('colspan', parseInt(label.attr('colspan'), 10) + 1);
            },
        });
    }
}
