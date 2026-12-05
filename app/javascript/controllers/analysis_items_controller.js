import { Controller } from '@hotwired/stimulus';
import { hide, isVisible, parseElements, show } from 'lib/dom';
import { nestedItem } from 'lib/nested_fields';
import { eventDetail } from 'lib/ujs';

// Items of an analysis (#analysis-items): an indicator added to the analysis
// is disabled in the indicator selector (the add link is hidden when no
// indicator is left), and enabled again when its item is removed (former
// backend/analyses.js)
const isIndicatorInput = (input) => input.id.slice(0, 25) === 'analysis_items_attributes' && input.id.slice(-14) === 'indicator_name';
const selector = () => document.querySelector("select[name='indicator_name']");
const inputs = (items) => items.flatMap((item) => [...item.children].filter((child) => child.matches('input')));

export default class extends Controller {
    connect() {
        this.added = (event) => this.indicatorAdded(parseElements(eventDetail(event)[0]));
        this.removed = (event) => {
            const item = nestedItem(event);
            if (item) this.indicatorRemoved([item]);
        };
        this.element.addEventListener('ajax:success', this.added);
        this.element.addEventListener('cocoon:before-remove', this.removed);
    }

    disconnect() {
        this.element.removeEventListener('ajax:success', this.added);
        this.element.removeEventListener('cocoon:before-remove', this.removed);
    }

    indicatorAdded(items) {
        const links = this.element.querySelectorAll('.links');
        inputs(items).forEach((input) => {
            if (!isIndicatorInput(input)) return;
            const select = selector();
            [...select.options].forEach((option) => {
                if (option.value !== input.value) return;
                option.setAttribute('hidden', 'true');
                option.setAttribute('disabled', 'true');
                const next = select.querySelector('option:not([disabled])');
                if (next) {
                    if (select.value === input.value) select.value = next.value;
                } else {
                    hide(links);
                }
            });
        });
    }

    indicatorRemoved(items) {
        inputs(items).forEach((input) => {
            if (!isIndicatorInput(input)) return;
            const select = selector();
            [...select.options].forEach((option) => {
                if (option.value === input.value) {
                    option.removeAttribute('hidden');
                    option.removeAttribute('disabled');
                }
            });
            this.element.querySelectorAll('.links').forEach((links) => {
                if (!isVisible(links)) show(links);
            });
        });
    }
}
