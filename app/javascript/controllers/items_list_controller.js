import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Nomenclature items lists (Backend::FormBuilder#items_list): checked items
// are highlighted and titled with their name; an indicator cannot be both
// frozen and variable in the product nature form (former
// backend/product_natures.js)
const MIRRORS = {
    product_nature_frozen_indicators_list: 'product_nature_variable_indicators_list',
    product_nature_variable_indicators_list: 'product_nature_frozen_indicators_list',
};

export default class extends Controller {
    connect() {
        // the mirror input is changed with jQuery
        this.unbind = onJQueryEvents(this.element, 'click change', (event) => this.toggle(event), '.nomenclature-item input');
    }

    disconnect() {
        this.unbind();
    }

    title(event) {
        const item = event.target.closest('.nomenclature-item');
        if (item && item.getAttribute('title') == null) item.setAttribute('title', item.querySelector('span').innerHTML);
    }

    toggle(event) {
        const input = event.currentTarget;
        const $ = window.jQuery;
        $(input).closest('label').toggleClass('checked', input.checked);
        const group = Object.keys(MIRRORS).find((name) => input.closest(`.control-group.${name}`));
        if (!group) return;
        const mirror = $(`.control-group.${MIRRORS[group]} .nomenclature-item input[value='${input.value}']`);
        if (mirror.is(':checked')) mirror.prop('checked', !input.checked).trigger('change');
    }
}
