import { Controller } from '@hotwired/stimulus';
import { displayDetails, filterableUnroll } from 'lib/selector_filters';
import { nestedItem } from 'lib/nested_fields';
import { selectorDetail, selectorFor, setUpSelectors } from 'lib/selector';
import { data, query } from 'lib/dom';

// Global controller (on the layout body): input[data-selector] are selectors
// (lib/selector), set up when they are in the page or inserted.
// The selected record updates the data-selector-update elements, the details
// of data-add-details selectors and the selectors it filters
// (data-filter-unroll); one selector menu is opened at once.
export default class extends Controller {
    connect() {
        setUpSelectors();
        this.listeners = [
            ['selector:change', (event) => {
                this.updateFromSelection(event, selectorDetail(event).selected);
                const filtering = event.target.closest('[data-filter-unroll]');
                if (filtering) filterableUnroll.filter(filtering, selectorDetail(event).options || {});
            }],
            ['cocoon:after-insert', (event) => {
                const item = nestedItem(event);
                if (!item) return;
                item.querySelectorAll('[data-add-details]').forEach((input) => {
                    query(input.dataset.addDetailsOn).forEach((trigger) => trigger.addEventListener('change', () => displayDetails(input)));
                });
            }],
            ['selector:menu-opened', (event) => {
                const opened = event.target.closest('.selector');
                document.querySelectorAll('.selector').forEach((selector) => {
                    if (selector === opened) return;
                    const input = selector.querySelector('input[data-selector]');
                    if (input && selectorFor(input)) selectorFor(input).close();
                });
            }],
        ];
        this.listeners.forEach(([name, listener]) => document.addEventListener(name, listener));
    }

    disconnect() {
        this.listeners.forEach(([name, listener]) => document.removeEventListener(name, listener));
    }

    updateFromSelection(event, value) {
        document.querySelectorAll('*[data-selector-update]').forEach((target) => {
            const scope = target.closest(target.dataset.selectorUseClosest);
            const source = scope ? scope.querySelector(`*[data-selector-id='${target.dataset.selectorUpdate}']`) : null;
            if (source === event.target && value) target.innerHTML = data(value, `item-${target.dataset.selectorUpdateWith}`) ?? "";
        });
        document.querySelectorAll('*[data-add-details]').forEach((element) => {
            if (value && element === event.target) displayDetails(element);
        });
    }
}
