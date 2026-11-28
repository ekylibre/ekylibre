import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { updateValues } from 'lib/trade';

// Conditioning selectors of items (on the whole page), linked to the variant
// selector given by data-variant-selector: the item fields are filled again
// when they change, and with data-conditioning-data-url, the coefficient and
// the unit name of the conditioning are fetched (former
// backend/purchase_process/conditioning.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'selector:change', (event, _value, isInitialization, options = {}) => {
            const selector = window.jQuery(event.currentTarget);
            if (selector.data('conditioning-data-url')) this.fetchConditioningData(selector);
            if (options.manuallyTriggered || !selector.data('variant-selector')) return;
            const variant = selector.closest('.nested-fields').find(selector.data('variant-selector')).first();
            updateValues(variant, isInitialization, event.currentTarget);
        }, '[data-conditioning-data-url], [data-variant-selector]');
    }

    disconnect() {
        this.unbind();
    }

    fetchConditioningData(selector) {
        const filterId = selector.selector('value');
        const variantId = selector.closest('.nested-item-form').find(selector.data('variant-selector')).first().selector('value');
        if (!filterId || !variantId) return;
        const quantity = selector.closest('.storing-calculation').find("[data-trade-component='quantity']");
        window.jQuery.getJSON(selector.data('conditioning-data-url'), { filter_id: filterId, variant_id: variantId }, (data) => {
            selector.data('coefficient', data.coefficient);
            selector.attr('data-coefficient', data.coefficient);
            selector.data('interpolate-data-attribute', data.unit_name);
            selector.attr('data-interpolate-data-attribute', data.unit_name);
            quantity.trigger('change');
        });
    }
}
