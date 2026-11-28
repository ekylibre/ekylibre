import { Controller } from '@hotwired/stimulus';
import { hasWidget } from 'lib/widget';
import { onJQueryEvents } from 'lib/jquery_events';

// Delivery items of the page (shipments, receptions, purchases, inventories…),
// as items are inserted and filled at once: fields filled from the chosen
// product, delivery mode blocks and parted items (former backend/deliveries.js)
const MODES = {
    "form label input[name='shipment[delivery_mode]']": (value) => `#delivery-mode-${value}`,
    "form label input[name='delivery[mode]']": (value) => `#${value}`,
};

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbinds = Object.entries(MODES).map(([selector, block]) => {
            $(this.element).find(selector).each((_index, input) => this.showMode(input, selector, block));
            return onJQueryEvents(this.element, 'click', (event) => this.showMode(event.currentTarget, selector, block), selector);
        });
        this.unbinds.push(
            onJQueryEvents(this.element, 'selector:set', (event, wasInitializing) => this.productChanged($(event.currentTarget), wasInitializing), '*[data-product-of-delivery-item]'),
            onJQueryEvents(this.element, 'click', (event) => {
                const parted = $(event.currentTarget);
                parted.closest('.delivery-item').find('.item-quantifier').toggleClass('hidden', !parted.is(':checked'));
            }, '.item-parted'),
        );
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    // Shows the block of the checked mode only
    showMode(input, selector, block) {
        const $ = window.jQuery;
        if (!$(input).is(':checked')) return;
        $(input).closest('form').find(selector.replace(/^form label /, '')).each((_index, mode) => $(block($(mode).val())).hide());
        $(block($(input).val())).show();
    }

    productChanged(element, wasInitializing) {
        const $ = window.jQuery;
        const options = element.data('product-of-delivery-item');
        const productId = element.selector('value');
        if (productId == null) {
            console.warn('Cannot get product ID');
            return;
        }
        const item = element.closest('.delivery-item');
        $.ajax({
            url: options.url.replace(/\bRECORD_ID\b/g, productId),
            data: { sale_nature_id: options.sale_nature_id, planned_at: options.planned_at },
            dataType: 'json',
            success: (data) => {
                const unit = item.find('.item-population-unit-name');
                if (data.conditioning_unit_name) {
                    unit.show();
                    unit.html(data.conditioning_unit_name);
                    item.attr('data-conditioning-unit-name', data.conditioning_unit_name);
                } else if (data.unit_name) {
                    unit.html(data.unit_name);
                    item.attr('data-unit-name', data.unit_name);
                } else {
                    unit.html('#');
                }
                if (!wasInitializing) item.find('.item-unit-pretax-sale-amount').val(data.default_sale_price || 0.00);
                if (data.variant) item.find('.item-variant-name').html(data.variant.name);
                this.fillPopulation(element, item, data);
                this.applyWhenItems(item, data, options.scope);
            },
            error(_request, _status, error) {
                console.log(`Error while retrieving price and tax fields content: ${error}`);
            },
        });
    }

    fillPopulation(element, item, data) {
        const pop = item.find('.item-population');
        const total = item.find('.item-population-total');
        const prefilled = element.closest('tr').find('.prefilled-conditioning');
        if (prefilled.length > 0 && data.conditioning_coefficient) {
            total.html(data.population);
            pop.val((prefilled.data('conditioningQuantity') * prefilled.data('conditioningCoefficient')) / data.conditioning_coefficient);
        } else if (data.population) {
            total.html(data.population);
        } else {
            total.html('&ndash;');
            pop.attr('placeholder', '0');
        }
        pop.attr('min', 0);
        pop.attr('max', data.population);
        if (data.population_counting === 'unitary') {
            pop.attr('disabled', 'disabled');
        } else {
            pop.removeAttr('disabled');
        }
        if (data.population_counting === 'integer') {
            pop.attr('step', 1);
        } else if (data.population_counting === 'decimal') {
            pop.removeAttr('step');
        }
    }

    // Fields marked with data-when-item are set, shown, hidden or filtered
    // from the product data given by their data-when-item key
    applyWhenItems(item, data, initialScope) {
        const $ = window.jQuery;
        let scope = initialScope;
        item.find('*[data-when-item]').each((_index, field) => {
            const $field = $(field);
            const key = $field.data('when-item');
            const inScope = () => typeof $field.data('when-scope') === 'undefined' || $field.data('when-scope') === scope;
            if (typeof data[key] === 'undefined') {
                if (inScope() && typeof $field.data('when-prop-value') !== 'undefined') $field.prop($field.data('when-prop-value'), false);
                if (typeof $field.data('when-display-value') !== 'undefined' && inScope()) {
                    $field.toggle($field.data('when-display-value') !== true);
                    $field.trigger('visibility:change');
                }
                return;
            }
            if (inScope()) {
                if (typeof $field.data('when-set-value') !== 'undefined') this.setWhenValue($field, data[key]);
                if (typeof $field.data('when-prop-value') !== 'undefined') $field.prop($field.data('when-prop-value'), true);
                if (typeof $field.data('when-display-value') !== 'undefined') {
                    $field.toggle($field.data('when-display-value') === true);
                    $field.trigger('visibility:change');
                }
            }
            if (typeof $field.data('when-filter-value') !== 'undefined') {
                scope = `scope[${Object.keys($field.data('when-filter-value'))[0]}]=${data[key]}`;
                let url = $field.data('selector');
                if (url.indexOf(scope) < 0) url += (url.indexOf('?') < 0 ? '?' : '&') + scope;
                $field.attr('data-selector', url);
            }
        });
    }

    setWhenValue($field, value) {
        const $ = window.jQuery;
        if ($field.data('when-set-value') !== 'RECORD_VALUE') {
            $field.val($field.data('when-set-value'));
            return;
        }
        const newVal = typeof value === 'string' ? value.toLowerCase() : value;
        const field = $field.get(0);
        if (hasWidget($field, 'selector')) {
            $field.selector('value', newVal);
        } else if (field._flatpickr != null) {
            field._flatpickr.setDate(newVal);
        } else if ($field.is('select')) {
            $field.val(newVal).change();
        } else if ($field.is('input')) {
            $field.val(newVal);
        } else {
            $field.html(newVal);
        }
        $field.trigger('change');
        if (typeof newVal === 'string') {
            try {
                const shape = $.parseJSON(newVal);
                if ((shape.geometries != null && shape.geometries.length > 0) || (shape.coordinates != null && shape.coordinates.length > 0)) {
                    $field.mapeditor('show', shape);
                    $field.mapeditor('edit', shape);
                    try { $field.mapeditor('view', 'edit'); } catch (_error) { /* no edit view */ }
                }
            } catch (_error) { /* not a shape */ }
        }
        if (!$field.is('select')) $field.val(newVal);
    }
}
