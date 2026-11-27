import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { computeValidity } from 'lib/calcul';

// Element marked valid or invalid whether the numerical values of the fields
// given by data-valid-if-equality-between are equal (or different with
// data-valid-if-difference-between). With data-submit-if-valid, its form is
// submitted when it becomes valid (former calcul.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const element = $(this.element);
        const difference = element.data('valid-if-equality-between') == null;
        const selector = difference ? element.data('valid-if-difference-between') : element.data('valid-if-equality-between');
        const update = () => computeValidity(element, selector, difference);
        const unbindFields = onJQueryEvents(document, 'keyup change', update, selector);
        const unbindVisibility = onJQueryEvents(document, 'visibility:change', (_event, hiddenOrShown) => {
            if ($(selector).toArray().some((field) => $.contains(hiddenOrShown, field))) update();
        });
        // A change of a field inside the element is checked after the
        // validity is updated, as the deepest delegated handlers ran first
        const unbindSubmit = onJQueryEvents(this.element, 'change', (event) => {
            if (event.target !== this.element && $(event.target).is(selector)) update();
            if (element.hasClass('valid') && element.data('submit-if-valid') === true) {
                const form = element.closest('form');
                if (form.length) form.submit();
            }
        });
        this.unbind = () => { unbindFields(); unbindVisibility(); unbindSubmit(); };
        if ($(selector).length) update();
    }

    disconnect() {
        this.unbind();
    }
}
