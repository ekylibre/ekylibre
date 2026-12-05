import { Controller } from '@hotwired/stimulus';
import { data, on } from 'lib/dom';
import { selectorDetail, selectorFor } from 'lib/selector';

// Wrapper of a link (and optionally a selector input) acting on the rows
// checked in the list of the page: the link URL gets the IDs of the checked
// rows (<model>_ids parameter) and the selected value (parameter named after
// the selector input); the link is enabled when rows are checked and a value
// is selected, the selector when rows are checked (former
// backend/entries_ledgers.js)
export default class extends Controller {
    static values = { model: String };

    connect() {
        this.buttons = [...this.element.children].filter((child) => child.matches('a'));
        this.selectors = [...this.element.querySelectorAll('input[data-selector]')];
        this.unbinds = [
            on(document, 'change', 'input[data-list-selector]', () => {
                const selected = this.selectedItems();
                this.setUrlParam(selected.map((input) => data(input, 'listSelector')), `${this.modelValue}_ids`);
                this.updateStates(selected);
            }),
            ...this.selectors.map((input) => on(input, 'selector:change', (event) => {
                if (selectorDetail(event).wasInitializing) return;
                this.setUrlParam([selectorFor(this.selectors[0]).value()], this.selectors[0].id);
                this.updateStates(this.selectedItems());
            })),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    selectedItems() {
        return [...document.querySelectorAll('input[data-list-selector]:checked')].filter((input) => /\d/.test(input.dataset.listSelector));
    }

    setUrlParam(values, param) {
        if (values.length === 0) return;
        const regExp = new RegExp(`${param}=(\\d|,)+`);
        this.buttons.forEach((button) => { button.href = button.getAttribute('href').replace(regExp, `${param}=${values.join(',')}`); });
    }

    updateStates(selected) {
        const value = this.selectors[0] ? this.selectors[0].value : undefined;
        this.buttons.forEach((button) => button.classList.toggle('disabled', !(selected.length > 0 && value != '')));
        this.selectors.forEach((input) => { input.disabled = !(selected.length > 0); });
    }
}
