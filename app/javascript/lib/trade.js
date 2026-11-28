// Amounts of sale and purchase items (former backend/trade.js): an item is the
// element marked with data-trade-item, its fields are marked with
// data-trade-component (quantity, unit_pretax_amount, tax, amount…)

import { toggleValidateButton } from 'lib/forms';
import { widgetInstance } from 'lib/widget';

const $ = (...args) => window.jQuery(...args);

export function round(value, digits) {
    const magnitude = Math.pow(10, digits);
    return (Math.round(value * magnitude) / magnitude).toFixed(digits);
}

export function find(item, name) {
    return item.find(`*[data-trade-component='${name}']`);
}

const COMPONENTS = ['unit_pretax_amount', 'quantity', 'credited_quantity', 'reduction_percentage', 'tax', 'pretax_amount', 'amount'];

export function itemValues(item) {
    const values = {};
    COMPONENTS.forEach((name) => { values[name] = find(item, name).numericalValue(); });
    return values;
}

function setValues(item, updates) {
    Object.entries(updates).forEach(([name, value]) => find(item, name).numericalValue(value));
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
export function compute(kind, item, component) {
    let name = component.data('trade-component');
    if (kind === 'purchase') {
        if (['unit_pretax_amount', 'quantity', 'reduction_percentage', 'tax'].includes(name)) return updateUnitPretaxAmount(item);
        if (name === 'pretax_amount') return updatePretaxAmount(item);
        if (['amount', 'conditionning', 'conditionning_quantity'].includes(name) && item.closest('tbody').is('[data-trade-type="quick_affair"]')) return updateAmount(item);
    } else if (kind === 'sale') {
        if (!['unit_pretax_amount', 'pretax_amount', 'amount'].includes(name)) name = item.find('*[data-compute-from-updater]').val();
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

function showTaxOptions($taxSelector, taxIds) {
    if (taxIds.length <= 1) return;
    $taxSelector.children('option').each((_index, option) => {
        $(option).toggle(taxIds.includes(parseInt(option.value, 10)));
    });
}

function fillSubscription(item, subscription) {
    if (subscription != null) {
        if (subscription.nature_name != null) item.find('.subscription_nature_name').html(subscription.nature_name);
        if (subscription.started_on != null) item.find('.subscription_started_on').val(subscription.started_on);
        if (subscription.stopped_on != null) item.find('.subscription_stopped_on').val(subscription.stopped_on);
        if (subscription.address_id != null) item.find('.subscription_address_id').first().selector('value', subscription.address_id);
        item.find('.subscription').show();
    } else {
        item.find('.subscription').hide();
        item.find('.subscription_address_id').first().selector('clear');
        item.find('.subscription_started_on').val('');
        item.find('.subscription_stopped_on').val('');
    }
}

// The unit name tag historically receives the variant name
function fillUnit(item, options, unit, name) {
    if (unit.name) item.find(options.unit_name_tag || '.unit-name').html(name);
    if (unit.conditioning_id) {
        const conditioningSelector = item.find("[id$='conditioning_unit_id']");
        if (!conditioningSelector.val()) widgetInstance(conditioningSelector, 'selector').value(unit.conditioning_id, true);
    }
    let input = item.find(options.unit_pretax_amount_field || "*[data-trade-component='unit_pretax_amount']");
    if (unit.pretax_amount != null) {
        input.val(unit.pretax_amount);
        input.trigger('unit-value:change');
    } else if (input.val() === '') {
        input.val(0);
    }
    input = item.find(options.unit_amount_field || "*[data-trade-component='unit_amount']");
    if (unit.amount != null) {
        input.val(unit.amount);
    } else if (input.val() === '') {
        input.val(0);
    }
}

// Fills the fields of the item of the given variant selector (marked with
// data-variant-of-deal-item) from the variant details. The conditioning
// selected in the item is cleared unless it is the source of the change.
export function updateValues($element, isInitialization, source = $element[0]) {
    const options = $element.data('variant-of-deal-item');
    if (!options) return;
    const variantId = $element.selector('value');
    if (variantId == null) {
        console.warn('Cannot get variant ID');
        return;
    }
    const form = $element.closest('form');
    const params = {};
    form.find('#sale_client_id, #purchase_supplier_id, #sale_address_id, #purchase_address_id').each((_index, field) => {
        const value = $(field).selector('value');
        if (value != null) params[field.id] = value;
    });
    const $conditioningSelector = $element.closest($element.data('parent')).find($element.data('filter-unroll'));
    if ($conditioningSelector[0] !== source && !isInitialization) {
        $conditioningSelector.closest('.selector').find('.selector-value').attr('value', '');
        $conditioningSelector.val('');
    }
    if ($conditioningSelector.length) {
        const conditioningId = $conditioningSelector.first().selector('value');
        if (conditioningId) params.conditioning_id = conditioningId;
    }
    params.reference_date = form.find('[data-deal-reference-date]').val();

    const item = $element.closest('*[data-trade-item]');
    window.jQuery.ajax({
        url: options.url.replace(/\bRECORD_ID\b/g, variantId),
        data: params,
        dataType: 'json',
        success(data) {
            if (data.name) item.find(options.label_field || '.label').val(data.name);
            if (data.depreciable) {
                item.find('.fixed-asset').show();
                if (item.find(".sale_items_preexisting_asset input[type='checkbox']").prop('checked')) item.find('#new_asset').hide();
            } else {
                item.find('.fixed-asset').hide();
            }
            fillSubscription(item, data.subscription);

            const tradeType = item.data('tradeItem');
            const $taxSelector = item.find("*[data-trade-component='tax']");
            const taxIds = ['purchase', 'sale'].includes(tradeType) ? data.tax_ids[tradeType] : null;
            if (taxIds != null) showTaxOptions($taxSelector, taxIds);

            if (!isInitialization && data.unit) {
                fillUnit(item, options, data.unit, data.name);
                updateUnitPretaxAmount(item);
                toggleValidateButton(item, false);
                if (taxIds != null && taxIds.length > 0) $taxSelector.val(taxIds[0]);
            }
            updateUnitPretaxAmount(item);
        },
        error(_request, _status, error) {
            console.log(`Error while retrieving price and tax fields content: ${error}`);
        },
    });
}
