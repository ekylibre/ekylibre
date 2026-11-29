import { Controller } from '@hotwired/stimulus';
import { hasSelector, selectorDetail, selectorFor } from 'lib/selector';
import { mapEditorFor } from 'lib/map_editor';
import { data, dispatch, hide, on, show, toggle } from 'lib/dom';
import http from 'lib/http';

// Delivery items of the page (shipments, receptions, purchases, inventories…),
// as items are inserted and filled at once: fields filled from the chosen
// product, delivery mode blocks and parted items (former backend/deliveries.js)
const MODES = {
    "form label input[name='shipment[delivery_mode]']": (value) => `#delivery-mode-${value}`,
    "form label input[name='delivery[mode]']": (value) => `#${value}`,
};
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);

export default class extends Controller {
    connect() {
        this.unbinds = Object.entries(MODES).map(([selector, block]) => {
            all(this.element, selector).forEach((input) => this.showMode(input, selector, block));
            return on(this.element, 'click', selector, (_event, input) => this.showMode(input, selector, block));
        });
        this.unbinds.push(
            on(this.element, 'selector:set', '*[data-product-of-delivery-item]', (event, element) => this.productChanged(element, selectorDetail(event).wasInitializing)),
            on(this.element, 'click', '.item-parted', (_event, parted) => {
                all(parted.closest('.delivery-item'), '.item-quantifier').forEach((quantifier) => quantifier.classList.toggle('hidden', !parted.checked));
            }),
        );
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    // Shows the block of the checked mode only
    showMode(input, selector, block) {
        if (!input.checked) return;
        all(input.closest('form'), selector.replace(/^form label /, '')).forEach((mode) => hide(document.querySelectorAll(block(mode.value))));
        show(document.querySelectorAll(block(input.value)));
    }

    productChanged(element, wasInitializing) {
        const options = data(element, 'productOfDeliveryItem');
        const productId = selectorFor(element).value();
        if (productId == null) {
            console.warn('Cannot get product ID');
            return;
        }
        const item = element.closest('.delivery-item');
        const params = { sale_nature_id: options.sale_nature_id, planned_at: options.planned_at };
        http.get(options.url.replace(/\bRECORD_ID\b/g, productId), { params }).then(({ data: product }) => {
            const units = all(item, '.item-population-unit-name');
            if (product.conditioning_unit_name) {
                show(units);
                units.forEach((unit) => { unit.innerHTML = product.conditioning_unit_name; });
                item.setAttribute('data-conditioning-unit-name', product.conditioning_unit_name);
            } else if (product.unit_name) {
                units.forEach((unit) => { unit.innerHTML = product.unit_name; });
                item.setAttribute('data-unit-name', product.unit_name);
            } else {
                units.forEach((unit) => { unit.innerHTML = '#'; });
            }
            if (!wasInitializing) all(item, '.item-unit-pretax-sale-amount').forEach((amount) => { amount.value = product.default_sale_price || 0.00; });
            if (product.variant) all(item, '.item-variant-name').forEach((name) => { name.innerHTML = product.variant.name; });
            this.fillPopulation(element, item, product);
            this.applyWhenItems(item, product, options.scope);
        }).catch((error) => console.log(`Error while retrieving price and tax fields content: ${error.message}`));
    }

    fillPopulation(element, item, product) {
        const populations = all(item, '.item-population');
        const totals = all(item, '.item-population-total');
        const row = element.closest('tr');
        const prefilled = row ? row.querySelector('.prefilled-conditioning') : null;
        if (prefilled && product.conditioning_coefficient) {
            totals.forEach((total) => { total.innerHTML = product.population; });
            const value = (data(prefilled, 'conditioningQuantity') * data(prefilled, 'conditioningCoefficient')) / product.conditioning_coefficient;
            populations.forEach((population) => { population.value = value; });
        } else if (product.population) {
            totals.forEach((total) => { total.innerHTML = product.population; });
        } else {
            totals.forEach((total) => { total.innerHTML = '&ndash;'; });
            populations.forEach((population) => population.setAttribute('placeholder', '0'));
        }
        populations.forEach((population) => {
            population.setAttribute('min', 0);
            population.setAttribute('max', product.population);
            if (product.population_counting === 'unitary') {
                population.setAttribute('disabled', 'disabled');
            } else {
                population.removeAttribute('disabled');
            }
            if (product.population_counting === 'integer') {
                population.setAttribute('step', 1);
            } else if (product.population_counting === 'decimal') {
                population.removeAttribute('step');
            }
        });
    }

    // Fields marked with data-when-item are set, shown, hidden or filtered
    // from the product data given by their data-when-item key
    applyWhenItems(item, product, initialScope) {
        let scope = initialScope;
        all(item, '*[data-when-item]').forEach((field) => {
            const key = data(field, 'whenItem');
            const inScope = () => typeof data(field, 'whenScope') === 'undefined' || data(field, 'whenScope') === scope;
            const propValue = data(field, 'whenPropValue');
            const displayValue = data(field, 'whenDisplayValue');
            if (typeof product[key] === 'undefined') {
                if (inScope() && typeof propValue !== 'undefined') field[propValue] = false;
                if (typeof displayValue !== 'undefined' && inScope()) {
                    toggle(field, displayValue !== true);
                    dispatch(field, 'visibility:change');
                }
                return;
            }
            if (inScope()) {
                if (typeof data(field, 'whenSetValue') !== 'undefined') this.setWhenValue(field, product[key]);
                if (typeof propValue !== 'undefined') field[propValue] = true;
                if (typeof displayValue !== 'undefined') {
                    toggle(field, displayValue === true);
                    dispatch(field, 'visibility:change');
                }
            }
            const filterValue = data(field, 'whenFilterValue');
            if (typeof filterValue !== 'undefined') {
                scope = `scope[${Object.keys(filterValue)[0]}]=${product[key]}`;
                let url = field.getAttribute('data-selector');
                if (url.indexOf(scope) < 0) url += (url.indexOf('?') < 0 ? '?' : '&') + scope;
                field.setAttribute('data-selector', url);
            }
        });
    }

    setWhenValue(field, value) {
        const setValue = data(field, 'whenSetValue');
        if (setValue !== 'RECORD_VALUE') {
            field.value = setValue;
            return;
        }
        const newVal = typeof value === 'string' ? value.toLowerCase() : value;
        if (hasSelector(field)) {
            selectorFor(field).value(newVal);
        } else if (field._flatpickr != null) {
            field._flatpickr.setDate(newVal);
        } else if (field.matches('select')) {
            field.value = newVal;
            dispatch(field, 'change');
        } else if (field.matches('input')) {
            field.value = newVal;
        } else {
            field.innerHTML = newVal;
        }
        dispatch(field, 'change');
        if (typeof newVal === 'string') {
            try {
                const shape = JSON.parse(newVal);
                const editor = mapEditorFor(field);
                if (editor && ((shape.geometries != null && shape.geometries.length > 0) || (shape.coordinates != null && shape.coordinates.length > 0))) {
                    editor.show(shape);
                    editor.edit(shape);
                    try { editor.view('edit'); } catch (_error) { /* no edit view */ }
                }
            } catch (_error) { /* not a shape */ }
        }
        if (!field.matches('select')) field.value = newVal;
    }
}
