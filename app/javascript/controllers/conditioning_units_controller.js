import { Controller } from '@hotwired/stimulus';
import { updateValues } from 'lib/trade';
import { selectorDetail, selectorFor } from 'lib/selector';
import { dispatch, on, query } from 'lib/dom';
import http from 'lib/http';

// Conditioning selectors of items (on the whole page), linked to the variant
// selector given by data-variant-selector: the item fields are filled again
// when they change, and with data-conditioning-data-url, the coefficient and
// the unit name of the conditioning are fetched (former
// backend/purchase_process/conditioning.js)
export default class extends Controller {
    connect() {
        this.unbind = on(this.element, 'selector:change', '[data-conditioning-data-url], [data-variant-selector]', (event, selector) => {
            const { wasInitializing: isInitialization, options = {} } = selectorDetail(event);
            if (selector.dataset.conditioningDataUrl) this.fetchConditioningData(selector);
            if (options.manuallyTriggered || !selector.dataset.variantSelector) return;
            const item = selector.closest('.nested-fields');
            const variant = item ? query(selector.dataset.variantSelector, item)[0] : null;
            if (variant) updateValues(variant, isInitialization, selector);
        });
    }

    disconnect() {
        this.unbind();
    }

    fetchConditioningData(selector) {
        const filterId = selectorFor(selector).value();
        const itemForm = selector.closest('.nested-item-form');
        const variant = itemForm ? query(selector.dataset.variantSelector, itemForm)[0] : null;
        const variantId = variant && selectorFor(variant) ? selectorFor(variant).value() : null;
        if (!filterId || !variantId) return;
        const calculation = selector.closest('.storing-calculation');
        const quantities = calculation ? calculation.querySelectorAll("[data-trade-component='quantity']") : [];
        http.get(selector.dataset.conditioningDataUrl, { params: { filter_id: filterId, variant_id: variantId } }).then(({ data }) => {
            selector.setAttribute('data-coefficient', data.coefficient);
            selector.setAttribute('data-interpolate-data-attribute', data.unit_name);
            quantities.forEach((quantity) => dispatch(quantity, 'change'));
        });
    }
}
