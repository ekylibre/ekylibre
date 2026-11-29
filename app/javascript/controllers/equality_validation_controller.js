import { Controller } from '@hotwired/stimulus';
import { computeValidity } from 'lib/calcul';
import { cssSelector, detailOf, on, query } from 'lib/dom';

// Element marked valid or invalid whether the numerical values of the fields
// given by data-valid-if-equality-between are equal (or different with
// data-valid-if-difference-between). With data-submit-if-valid, its form is
// submitted when it becomes valid (former calcul.js)
export default class extends Controller {
    connect() {
        const element = this.element;
        const difference = element.dataset.validIfEqualityBetween == null;
        const selector = difference ? element.dataset.validIfDifferenceBetween : element.dataset.validIfEqualityBetween;
        const update = () => computeValidity(element, selector, difference);
        const fields = () => query(selector);
        const unbindFields = on(document, 'keyup change', cssSelector(selector), update);
        const unbindVisibility = on(document, 'visibility:change', (event) => {
            const hiddenOrShown = (detailOf(event) || {}).element || event.target;
            if (fields().some((field) => hiddenOrShown.contains(field))) update();
        });
        // A change of a field inside the element is checked after the
        // validity is updated
        const unbindSubmit = on(element, 'change', (event) => {
            if (event.target !== element && event.target.matches(cssSelector(selector))) update();
            if (element.classList.contains('valid') && element.dataset.submitIfValid === 'true') {
                const form = element.closest('form');
                if (form) form.requestSubmit();
            }
        });
        this.unbind = () => { unbindFields(); unbindVisibility(); unbindSubmit(); };
        if (fields().length) update();
    }

    disconnect() {
        this.unbind();
    }
}
