// Reconciliation of receptions with purchase orders and of purchase invoices
// with receptions (former backend/purchase_process/reconciliation.js): the
// modal lists the items to reconcile, checked items become lines of the form
import { StateBadgeSet, StateSet } from 'components/state_badge_set';
import { Modal } from 'lib/ekylibre_modal';
import { selectorFor } from 'lib/selector';
import { dispatch, elements, isVisible, on } from 'lib/dom';
import http from 'lib/http';
import { icebergFor } from 'lib/iceberg';

const one = (root, selector) => (root ? root.querySelector(selector) : null);
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const setValue = (root, selector, value) => all(root, selector).forEach((field) => { field.value = value; });
const selectorValue = (input, value) => {
    if (input && selectorFor(input)) selectorFor(input).value(value);
};
const attributeOf = (element, name) => (element ? element.getAttribute(name) : null);

// Disables a selector (unroll) input and its dropdown button
export function disableSelectorInput(target) {
    elements(target).forEach((input) => {
        input.disabled = true;
        const siblings = [...input.parentElement.children].filter((child) => child !== input);
        if (siblings.length) siblings[siblings.length - 1].classList.add('disabled');
    });
}

// Marks the line of an item as invalid when it is not compliant
export function markNonCompliant(target, inputTarget) {
    const nestedFields = elements(target)[0];
    if (!nestedFields) return;
    const input = inputTarget ? elements(inputTarget)[0] : nestedFields.querySelector('.reception-item-non-compliant');
    nestedFields.classList.toggle('reception-form__nested-fields--invalid', !!input && input.checked);
}

// Updates the reconciliation and incident badges and the form state
export function refreshState() {
    const reconciled = !!document.querySelector('.nested-fields .nested-item-form[data-item-id]');
    const state = reconciled ? 'reconcile' : 'to-reconcile';
    new StateBadgeSet('#reconciliation-badges').setState(state);
    new StateSet('.reconciliable-form', 'reconciliable-form').setState(state);
    const incident = !!document.querySelector('.reception-form--late, .reception-form__nested-fields--invalid');
    new StateBadgeSet('#incident-badge').setState(incident ? 'incident' : null);
}

const simpleForm = (form) => (form ? form.closest('.simple_form') : null);
const isPurchaseInvoiceForm = (form) => !!simpleForm(form) && simpleForm(form).matches('.new_purchase_invoice, .edit_purchase_invoice');
const isReceptionForm = (form) => !!simpleForm(form) && simpleForm(form).matches('.new_reception, .edit_reception');

function modalOptions(url, supplierField, formSelector, param) {
    const data = { supplier: (document.querySelector(`input[name="${supplierField}"]`) || {}).value };
    const form = document.querySelector(formSelector);
    if (form) {
        const action = form.getAttribute('action');
        data[param] = action.substr(action.lastIndexOf('/') + 1);
    }
    return { url, data };
}

// HTML content of the modal (the request options of modalOptions)
const html = ({ url, data }) => http.get(url, { params: data, headers: { Accept: 'text/html, */*; q=0.01' } }).then((response) => response.data);

function modalContent(form) {
    if (isPurchaseInvoiceForm(form)) {
        return html(modalOptions('/backend/purchase_process/reconciliation/receptions_to_reconciliate', 'purchase_invoice[supplier_id]', '.edit_purchase_invoice', 'purchase_invoice'));
    }
    if (isReceptionForm(form)) {
        return html(modalOptions('/backend/purchase_process/reconciliation/purchase_orders_to_reconciliate', 'reception[sender_id]', '.edit_reception', 'reception'));
    }
    return Promise.reject('Modal type cannot be guessed!');
}

const displayedItemIds = () => all(document, '.nested-fields .nested-item-form[data-item-id]').map((form) => form.getAttribute('data-item-id'));
const siblingsOf = (element, selector) => [...element.parentElement.children].filter((child) => child !== element && child.matches(selector));

function computeTotals() {
    const checked = all(document, '.item-checkbox:checked');
    let totalQuantity = '';
    let totalAmount = '';
    if (checked.length) {
        const sum = (selector) => checked.reduce((total, checkbox) => total + (parseFloat(siblingsOf(checkbox, selector).map((sibling) => sibling.textContent).join('')) || 0), 0);
        const variantIds = checked.map((checkbox) => attributeOf(siblingsOf(checkbox, '.variant')[0], 'data-id'));
        if (new Set(variantIds).size === 1) totalQuantity = sum('.quantity-to-fill').toFixed(2);
        totalAmount = sum('.total-except-taxes').toFixed(2);
    }
    all(document, '.modal-footer .total-quantity').forEach((element) => { element.innerHTML = totalQuantity; });
    all(document, '.modal-footer .total-amount').forEach((element) => { element.innerHTML = totalAmount; });
}

// Checks the order checkbox when all its items are checked, and for
// receptions, proposes to close the order
function syncState(container, form) {
    const checked = Array.from(container.querySelectorAll('.item-checkbox')).map((checkbox) => checkbox.checked);
    const allChecked = checked.every(Boolean);
    container.querySelector('.model-checkbox').checked = allChecked;
    computeTotals();
    if (isReceptionForm(form)) {
        const closeBlock = container.querySelector('.close-purchase-order');
        closeBlock.querySelector(`input[type='radio'][value=${allChecked}]`).checked = true;
        closeBlock.classList.toggle('hidden', !checked.includes(true));
    }
}

// The former code gave callbacks (disabling the variant and conditioning
// selectors) as the events flag of the selector values: they never ran, the
// selectors are only set
function fillReceptionItem(lineForm, checkboxLine, itemId, quantity, conditioningId, annotation) {
    let reduction = checkboxLine.getAttribute('data-reduction-percentage');
    if (reduction === '' || reduction === null) reduction = 0;
    const taxId = checkboxLine.getAttribute('data-tax-id');
    lineForm.setAttribute('data-item-id', itemId);
    lineForm.setAttribute('data-non-compliant', checkboxLine.getAttribute('data-non-compliant'));
    const text = (selector) => (one(checkboxLine, selector) || {}).textContent;

    const alreadyPresent = all(document, '.purchase-item-attribute').some((input) => input.value === JSON.stringify([itemId]));
    if (!alreadyPresent) setValue(lineForm, '.purchase-item-attribute', JSON.stringify([itemId]));
    setValue(lineForm, '.form-field .invoice-quantity', quantity);
    setValue(lineForm, '.form-field .invoice-unit-amount', text('.item-value.unit-cost'));
    setValue(lineForm, '.form-field .invoice-discount-percentage', reduction);
    setValue(lineForm, '.form-field .pre-tax-invoice-total', text('.item-value.total-except-taxes'));
    selectorValue(one(lineForm, '.form-field .invoice-variant'), attributeOf(one(checkboxLine, '.variant'), 'data-id'));
    selectorValue(one(lineForm, '.invoice-conditioning'), conditioningId);
    selectorValue(one(lineForm, '.form-field .purchase_invoice_items_activity_budget .selector-search'), checkboxLine.getAttribute('data-activity-budget-id'));
    selectorValue(one(lineForm, '.form-field .purchase_invoice_items_team .selector-search'), checkboxLine.getAttribute('data-team-id'));
    all(lineForm, '.annotation-logo .annotation-field').forEach((field) => dispatch(field, 'click'));
    setValue(lineForm, '.annotation-section .annotation', annotation);
    all(lineForm, '.form-field .supplier-ref-value').forEach((element) => { element.textContent = checkboxLine.getAttribute('data-supplier-ref'); });
    all(lineForm, '.form-field .supplier-ref-block').forEach((element) => element.classList.remove('hidden'));

    all(lineForm, '.form-field .vat-total').forEach((vat) => {
        const first = vat.querySelector('option');
        vat.value = taxId || (first ? first.value : '');
        dispatch(vat, 'change');
    });
    setTimeout(() => all(document, '.form-field .invoice-total').forEach((total) => dispatch(total, 'change')), 1000);
}

function fillPurchaseOrderItem(lineForm, checkboxLine, itemId, quantity, conditioningId, annotation) {
    const variantType = checkboxLine.getAttribute('data-variant-type');
    setValue(lineForm, '.purchase-item-attribute', itemId);
    selectorValue(one(lineForm, '.reception-conditionning'), conditioningId);
    selectorValue(one(lineForm, '.item-block-role .parcel-item-variant'), attributeOf(one(checkboxLine, '.variant'), 'data-id'));
    setValue(lineForm, '.hidden.purchase-item-attribute', itemId);
    all(lineForm, '.annotation-logo .annotation-field').forEach((field) => dispatch(field, 'click'));
    setValue(lineForm, '.annotation-section .annotation', annotation);
    if (variantType === 'service' || variantType === 'cost') {
        setValue(lineForm, '.reception-quantity', quantity);
        all(lineForm, '.buttons button[data-validate="item-form"]').forEach((button) => button.removeAttribute('disabled'));
    } else {
        setValue(one(lineForm, '.nested-fields.storing-fields'), '.storing-quantifier .storing-quantity', quantity);
    }
}

// Adds a line of the variant type of the item, filled from the item
function createLine(checkbox, isPurchaseOrderModal) {
    const checkboxLine = checkbox.closest('.item');
    const button = { service: '.row-footer .add-service', cost: '.row-footer .add-fees' }[checkboxLine.getAttribute('data-variant-type')] || '.row-footer .add-merchandise';
    all(document, button).forEach((element) => all(element, '.add_fields').forEach((link) => link.click()));

    const forms = all(document, 'table.list .nested-fields .nested-item-form');
    const last = forms[forms.length - 1];
    const lineForm = last && isVisible(last) ? last : null;
    if (!lineForm) return;
    const itemId = checkbox.getAttribute('data-id');
    const quantity = (one(checkboxLine, '.item-value.quantity-to-fill') || {}).textContent;
    const conditioningId = checkboxLine.getAttribute('data-conditioning-unit-id');
    const annotation = checkboxLine.getAttribute('data-annotation');
    lineForm.setAttribute('data-item-id', itemId);
    lineForm.setAttribute('data-non-compliant', checkboxLine.getAttribute('data-non-compliant'));
    if (isPurchaseOrderModal === 'true') {
        fillPurchaseOrderItem(lineForm, checkboxLine, itemId, quantity, conditioningId, annotation);
    } else {
        fillReceptionItem(lineForm, checkboxLine, itemId, quantity, conditioningId, annotation);
    }
    ['equipment', 'team', 'project_budget', 'activity_budget'].forEach((name) => {
        selectorValue(one(lineForm, `input[data-remember="${name}"]`), checkboxLine.getAttribute(`data-${name.replace('_', '-')}-id`));
    });
    all(lineForm, '.no-reconciliate-item-state').forEach((element) => element.classList.add('hidden'));
    all(lineForm, '.reconciliate-item-state').forEach((element) => element.classList.remove('hidden'));
    const line = lineForm.parentElement && lineForm.parentElement.matches('.nested-fields') ? lineForm.parentElement : null;
    const iceberg = line ? icebergFor(line) : null;
    if (iceberg) iceberg.bindSelectorsInitialization(() => iceberg.setCocoonFormSubmitable());
}

// Marks the order of the item to be closed with the reception
function closeOrderUpdate(checkbox, formContainers) {
    const order = checkbox.closest('.model');
    const close = one(order, '.close-purchase-order input[type="radio"][value="true"]');
    if (close && close.checked) {
        const orderId = attributeOf(one(order, '.model-checkbox'), 'data-id');
        formContainers.forEach((container) => setValue(container, '.purchase-order-to-close-id', orderId));
    }
}

function validate(content) {
    const displayed = displayedItemIds();
    all(content, '.item-checkbox:checked').forEach((checkbox, index) => {
        const isPurchaseOrderModal = (one(checkbox.closest('.modal-content'), '#is-purchase-orders') || {}).value;
        if (!displayed.includes(checkbox.getAttribute('data-id'))) {
            createLine(checkbox, isPurchaseOrderModal);
            if (index === 0 && isPurchaseOrderModal === 'false') {
                selectorValue(document.getElementById('purchase_invoice_responsible_id'), checkbox.closest('.item').getAttribute('data-responsible-id'));
            }
        }
        if (isPurchaseOrderModal === 'true') {
            closeOrderUpdate(checkbox, all(document, `table.list .nested-fields .nested-item-form[data-item-id='${checkbox.dataset.id}']`));
        }
    });
    displayed.forEach((id) => {
        const checkbox = one(content, `.item-checkbox[data-id='${id}']`);
        if (checkbox && !checkbox.checked) {
            all(document, `.nested-fields .nested-item-form[data-item-id='${id}']`).forEach((form) => {
                all(form.closest('tbody'), 'a.remove-item').forEach((link) => link.click());
            });
        }
    });
    refreshState();
}

// Opens the reconciliation modal of the given form
export function openReconciliationModal(target) {
    const form = elements(target)[0];
    return Modal.open('#purchase_process_reconciliation', modalContent(form)).then((modal) => {
        const content = modal.getContent();
        const root = content.querySelector('.purchase-orders');
        on(root, 'click', '.item-checkbox', (event) => syncState(event.target.closest('.model'), form));
        on(root, 'click', '.model-checkbox', (event) => {
            const container = event.target.closest('.model');
            container.querySelectorAll('.item-checkbox').forEach((checkbox) => { checkbox.checked = event.target.checked; });
            syncState(container, form);
        });
        displayedItemIds().forEach((id) => {
            const checkbox = content.querySelector(`.item input[type='checkbox'][data-id='${id}']`);
            if (checkbox) {
                checkbox.checked = true;
                syncState(checkbox.closest('.model'), form);
            }
        });
        content.querySelectorAll('.valid-modal').forEach((button) => button.addEventListener('click', () => {
            validate(content);
            modal.close();
        }));
        return modal;
    });
}
