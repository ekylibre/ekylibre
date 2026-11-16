import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Wrapper of a link (and optionally a selector input) acting on the rows
// checked in the list of the page: the link URL gets the IDs of the checked
// rows (<model>_ids parameter) and the selected value (parameter named after
// the selector input); the link is enabled when rows are checked and a value
// is selected, the selector when rows are checked (former
// backend/entries_ledgers.js)
export default class extends Controller {
    static values = { model: String };

    connect() {
        const $ = window.jQuery;
        this.button = $(this.element).children('a');
        this.selector = $(this.element).find('input[data-selector]');
        this.unbinds = [
            onJQueryEvents(document, 'change', () => {
                const selected = this.selectedItems();
                this.setUrlParam(selected.map(function () { return $(this).data('list-selector'); }).toArray(), `${this.modelValue}_ids`);
                this.updateStates(selected);
            }, 'input[data-list-selector]'),
        ];
        this.selector.each((index, input) => {
            this.unbinds.push(onJQueryEvents(input, 'selector:change', (event, selectedElement, wasInitializing) => {
                if (wasInitializing) return;
                this.setUrlParam([$(this.selector[0]).selector('value')], this.selector.attr('id'));
                this.updateStates(this.selectedItems());
            }));
        });
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    selectedItems() {
        const $ = window.jQuery;
        return $('input[data-list-selector]:checked').filter(function () {
            return /\d/.test($(this).data('list-selector'));
        });
    }

    setUrlParam(values, param) {
        if (values.length === 0) return;
        const regExp = new RegExp(`${param}=(\\d|,)+`);
        this.button.prop('href', this.button.attr('href').replace(regExp, `${param}=${values.join(',')}`));
    }

    updateStates(selected) {
        this.button.toggleClass('disabled', !(selected.length > 0 && this.selector.val() != ''));
        this.selector.prop('disabled', !(selected.length > 0));
    }
}
