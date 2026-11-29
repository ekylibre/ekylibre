import { Controller } from '@hotwired/stimulus';
import { dispatch, on } from 'lib/dom';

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
        this.unbind = on(this.element, 'click change', '.nomenclature-item input', (_event, input) => this.toggle(input));
    }

    disconnect() {
        this.unbind();
    }

    title(event) {
        const item = event.target.closest('.nomenclature-item');
        if (item && item.getAttribute('title') == null) item.setAttribute('title', item.querySelector('span').innerHTML);
    }

    toggle(input) {
        const label = input.closest('label');
        if (label) label.classList.toggle('checked', input.checked);
        const group = Object.keys(MIRRORS).find((name) => input.closest(`.field-group.${name}`));
        if (!group) return;
        document.querySelectorAll(`.field-group.${MIRRORS[group]} .nomenclature-item input[value='${input.value}']`).forEach((mirror) => {
            if (!mirror.checked) return;
            mirror.checked = !input.checked;
            dispatch(mirror, 'change');
        });
    }
}
