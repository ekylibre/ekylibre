// Amounts of sale and purchase items (former backend/trade.js): an item is the
// element marked with data-trade-item, its fields are marked with
// data-trade-component (quantity, unit_pretax_amount, tax, amount…)
import { toggleValidateButton } from 'lib/forms';
import { selectorFor } from 'lib/selector';
import { numericalValue } from 'lib/calcul';
import { data, dispatch, elements, hide, query, show } from 'lib/dom';
import http from 'lib/http';

const first = (target) => elements(target)[0];

export function round(value, digits) {
    const magnitude = Math.pow(10, digits);
    return (Math.round(value * magnitude) / magnitude).toFixed(digits);
}

export function find(item, name) {
    return first(item).querySelector(`*[data-trade-component='${name}']`);
}

const COMPONENTS = ['unit_pretax_amount', 'quantity', 'credited_quantity', 'reduction_percentage', 'tax', 'pretax_amount', 'amount'];

export function itemValues(item) {
    const values = {};
    COMPONENTS.forEach((name) => { values[name] = numericalValue(find(item, name)); });
    return values;
}

function setValues(item, updates) {
    Object.entries(updates).forEach(([name, value]) => numericalValue(find(item, name), value));
}

// Compute other amounts from unit pretax amount
export function updateUnitPretaxAmount(item) {
    const values = itemValues(item);
    const pretaxAmount = (values.unit_pretax_amount * values.quantity * (100.0 - values.reduction_percentage)) / 100.0;
    setValues(item, { pretax_amount: round(pretaxAmount, 2), amount: round(pretaxAmount * values.tax, 2) });
}

// Compute other amounts from pretax amount
function updatePretaxAmount(item) {
    const values = itemValues(item);
    setValues(item, {
        unit_pretax_amount: round(values.pretax_amount / ((values.quantity * (100.0 - values.reduction_percentage)) / 100.0), 2),
        amount: round(values.pretax_amount * values.tax, 2),
    });
}

// Compute other amounts from amount
function updateAmount(item) {
    const values = itemValues(item);
    const pretaxAmount = values.amount / values.tax;
    setValues(item, {
        pretax_amount: round(pretaxAmount, 2),
        unit_pretax_amount: round(pretaxAmount / ((values.quantity * (100.0 - values.reduction_percentage)) / 100.0), 2),
    });
}

function updateCreditedQuantity(item) {
    const values = itemValues(item);
    const pretaxAmount = (-1 * values.unit_pretax_amount * values.credited_quantity * (100.0 - values.reduction_percentage)) / 100.0;
    setValues(item, { pretax_amount: round(pretaxAmount, 2), amount: round(pretaxAmount * values.tax, 2) });
}

function creditedUnitPretaxAmount(values, pretaxAmount) {
    return -round(pretaxAmount / ((values.credited_quantity * (100.0 - values.reduction_percentage)) / 100.0), 2);
}

function updateCreditedPretaxAmount(item) {
    const values = itemValues(item);
    setValues(item, {
        unit_pretax_amount: creditedUnitPretaxAmount(values, values.pretax_amount),
        amount: round(values.pretax_amount * values.tax, 2),
    });
}

function updateCreditedAmount(item) {
    const values = itemValues(item);
    const pretaxAmount = values.amount / values.tax;
    setValues(item, {
        pretax_amount: round(pretaxAmount, 2),
        unit_pretax_amount: creditedUnitPretaxAmount(values, pretaxAmount),
    });
}

// Computes what has to be computed after a change of the component of the
// given item, according to its kind (data-trade-item)
export function compute(kind, target, component) {
    const item = first(target);
    let name = first(component).dataset.tradeComponent;
    if (kind === 'purchase') {
        if (['unit_pretax_amount', 'quantity', 'reduction_percentage', 'tax'].includes(name)) return updateUnitPretaxAmount(item);
        if (name === 'pretax_amount') return updatePretaxAmount(item);
        if (['amount', 'conditionning', 'conditionning_quantity'].includes(name) && item.closest('tbody[data-trade-type="quick_affair"]')) return updateAmount(item);
    } else if (kind === 'sale') {
        if (!['unit_pretax_amount', 'pretax_amount', 'amount'].includes(name)) name = (item.querySelector('*[data-compute-from-updater]') || {}).value;
        if (name === 'unit_pretax_amount') return updateUnitPretaxAmount(item);
        if (name === 'pretax_amount') return updatePretaxAmount(item);
        if (name === 'amount') return updateAmount(item);
    } else if (kind === 'crediting') {
        if (name === 'credited_quantity') return updateCreditedQuantity(item);
        if (name === 'pretax_amount') return updateCreditedPretaxAmount(item);
        if (name === 'amount') return updateCreditedAmount(item);
    }
    return undefined;
}

function showTaxOptions(taxSelector, taxIds) {
    if (!taxSelector || taxIds.length <= 1) return;
    [...taxSelector.children].filter((child) => child.matches('option')).forEach((option) => {
        if (taxIds.includes(parseInt(option.value, 10))) show(option); else hide(option);
    });
}

function fillSubscription(item, subscription) {
    const all = (selector) => item.querySelectorAll(selector);
    const setValue = (selector, value) => all(selector).forEach((field) => { field.value = value; });
    const address = item.querySelector('.subscription_address_id');
    if (subscription != null) {
        if (subscription.nature_name != null) all('.subscription_nature_name').forEach((name) => { name.innerHTML = subscription.nature_name; });
        if (subscription.started_on != null) setValue('.subscription_started_on', subscription.started_on);
        if (subscription.stopped_on != null) setValue('.subscription_stopped_on', subscription.stopped_on);
        if (subscription.address_id != null && address) selectorFor(address).value(subscription.address_id);
        show(all('.subscription'));
    } else {
        hide(all('.subscription'));
        if (address && selectorFor(address)) selectorFor(address).clear();
        setValue('.subscription_started_on', '');
        setValue('.subscription_stopped_on', '');
    }
}

// The unit name tag historically receives the variant name
function fillUnit(item, options, unit, name) {
    if (unit.name) query(options.unit_name_tag || '.unit-name', item).forEach((tag) => { tag.innerHTML = name; });
    if (unit.conditioning_id) {
        const conditioningSelector = item.querySelector("[id$='conditioning_unit_id']");
        if (conditioningSelector && !conditioningSelector.value) selectorFor(conditioningSelector).value(unit.conditioning_id, true);
    }
    const fill = (selector, value, event) => query(selector, item).forEach((input) => {
        if (value != null) {
            input.value = value;
            if (event) dispatch(input, event);
        } else if (input.value === '') {
            input.value = 0;
        }
    });
    fill(options.unit_pretax_amount_field || "*[data-trade-component='unit_pretax_amount']", unit.pretax_amount, 'unit-value:change');
    fill(options.unit_amount_field || "*[data-trade-component='unit_amount']", unit.amount);
}

// Fills the fields of the item of the given variant selector (marked with
// data-variant-of-deal-item) from the variant details. The conditioning
// selected in the item is cleared unless it is the source of the change.
export function updateValues(target, isInitialization, source = first(target)) {
    const element = first(target);
    const options = data(element, 'variantOfDealItem');
    if (!options) return;
    const variantId = selectorFor(element).value();
    if (variantId == null) {
        console.warn('Cannot get variant ID');
        return;
    }
    const form = element.closest('form');
    const params = {};
    form.querySelectorAll('#sale_client_id, #purchase_supplier_id, #sale_address_id, #purchase_address_id').forEach((field) => {
        const value = selectorFor(field) ? selectorFor(field).value() : null;
        if (value != null) params[field.id] = value;
    });
    const parent = element.closest(element.dataset.parent);
    const conditioningSelectors = parent ? query(element.dataset.filterUnroll, parent) : [];
    if (conditioningSelectors[0] !== source && !isInitialization) {
        conditioningSelectors.forEach((selector) => {
            const wrapper = selector.closest('.selector');
            if (wrapper) wrapper.querySelectorAll('.selector-value').forEach((value) => value.setAttribute('value', ''));
            selector.value = '';
        });
    }
    if (conditioningSelectors.length) {
        const conditioningId = selectorFor(conditioningSelectors[0]).value();
        if (conditioningId) params.conditioning_id = conditioningId;
    }
    params.reference_date = (form.querySelector('[data-deal-reference-date]') || {}).value;

    const item = element.closest('*[data-trade-item]');
    http.get(options.url.replace(/\bRECORD_ID\b/g, variantId), { params }).then(({ data: variant }) => {
        if (variant.name) query(options.label_field || '.label', item).forEach((label) => { label.value = variant.name; });
        const fixedAssets = item.querySelectorAll('.fixed-asset');
        if (variant.depreciable) {
            show(fixedAssets);
            const preexisting = item.querySelector(".sale_items_preexisting_asset input[type='checkbox']");
            if (preexisting && preexisting.checked) hide(item.querySelectorAll('#new_asset'));
        } else {
            hide(fixedAssets);
        }
        fillSubscription(item, variant.subscription);

        const tradeType = item.dataset.tradeItem;
        const taxSelector = item.querySelector("*[data-trade-component='tax']");
        const taxIds = ['purchase', 'sale'].includes(tradeType) ? variant.tax_ids[tradeType] : null;
        if (taxIds != null) showTaxOptions(taxSelector, taxIds);

        if (!isInitialization && variant.unit) {
            fillUnit(item, options, variant.unit, variant.name);
            updateUnitPretaxAmount(item);
            toggleValidateButton(item, false);
            if (taxIds != null && taxIds.length > 0 && taxSelector) taxSelector.value = taxIds[0];
        }
        updateUnitPretaxAmount(item);
    }).catch((error) => console.log(`Error while retrieving price and tax fields content: ${error.message}`));
}
