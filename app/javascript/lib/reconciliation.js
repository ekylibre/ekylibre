// Reconciliation of receptions with purchase orders and of purchase invoices
// with receptions (former backend/purchase_process/reconciliation.js): the
// modal lists the items to reconcile, checked items become lines of the form
import { StateBadgeSet, StateSet } from 'components/state_badge_set';
import { delegateListener } from 'lib/domEventUtils';
import { ajax } from 'services/ajax';
import { Modal } from 'lib/ekylibre_modal';

const $ = (...args) => window.jQuery(...args);

// Disables a selector (unroll) input and its dropdown button
export function disableSelectorInput($selectorInput) {
    $selectorInput.prop('disabled', true);
    $selectorInput.siblings(':last').addClass('disabled');
}

// Marks the line of an item as invalid when it is not compliant
export function markNonCompliant($nestedFields, $input) {
    const input = $input || $nestedFields.find('.reception-item-non-compliant');
    $nestedFields.toggleClass('reception-form__nested-fields--invalid', input.is(':checked'));
}

// Updates the reconciliation and incident badges and the form state
export function refreshState() {
    const reconciled = $('.nested-fields .nested-item-form[data-item-id]').length > 0;
    const state = reconciled ? 'reconcile' : 'to-reconcile';
    new StateBadgeSet('#reconciliation-badges').setState(state);
    new StateSet('.reconciliable-form', 'reconciliable-form').setState(state);
    const incident = $('.reception-form--late, .reception-form__nested-fields--invalid').length > 0;
    new StateBadgeSet('#incident-badge').setState(incident ? 'incident' : null);
}

const isPurchaseInvoiceForm = ($form) => $form.closest('.simple_form').is('.new_purchase_invoice, .edit_purchase_invoice');
const isReceptionForm = ($form) => $form.closest('.simple_form').is('.new_reception, .edit_reception');

function modalOptions(url, supplierField, formSelector, param) {
    const data = { supplier: $(`input[name="${supplierField}"]`).val() };
    const $form = $(formSelector);
    if ($form.length) {
        const action = $form.attr('action');
        data[param] = action.substr(action.lastIndexOf('/') + 1);
    }
    return { url, data };
}

function modalContent($form) {
    if (isPurchaseInvoiceForm($form)) {
        return ajax.html(modalOptions('/backend/purchase_process/reconciliation/receptions_to_reconciliate', 'purchase_invoice[supplier_id]', '.edit_purchase_invoice', 'purchase_invoice'));
    }
    if (isReceptionForm($form)) {
        return ajax.html(modalOptions('/backend/purchase_process/reconciliation/purchase_orders_to_reconciliate', 'reception[sender_id]', '.edit_reception', 'reception'));
    }
    return Promise.reject('Modal type cannot be guessed!');
}

const displayedItemIds = () => $('.nested-fields .nested-item-form[data-item-id]').map((_index, form) => $(form).attr('data-item-id')).toArray();

function computeTotals() {
    const $checked = $('.item-checkbox:checked');
    let totalQuantity = '';
    let totalAmount = '';
    if ($checked.length) {
        const sum = (selector) => $checked.toArray().reduce((total, checkbox) => total + (parseFloat($(checkbox).siblings(selector).text()) || 0), 0);
        const variantIds = $checked.map((_index, checkbox) => $(checkbox).siblings('.variant').data('id')).toArray();
        if (new Set(variantIds).size === 1) totalQuantity = sum('.quantity-to-fill').toFixed(2);
        totalAmount = sum('.total-except-taxes').toFixed(2);
    }
    $('.modal-footer .total-quantity').html(totalQuantity);
    $('.modal-footer .total-amount').html(totalAmount);
}

// Checks the order checkbox when all its items are checked, and for
// receptions, proposes to close the order
function syncState(container, $form) {
    const checked = Array.from(container.querySelectorAll('.item-checkbox')).map((checkbox) => checkbox.checked);
    const allChecked = checked.every(Boolean);
    container.querySelector('.model-checkbox').checked = allChecked;
    computeTotals();
    if (isReceptionForm($form)) {
        const closeBlock = container.querySelector('.close-purchase-order');
        closeBlock.querySelector(`input[type='radio'][value=${allChecked}]`).checked = true;
        closeBlock.classList.toggle('hidden', !checked.includes(true));
    }
}

function setSelector($selector, value, callback) {
    $selector.selector('value', value, callback);
}

function fillReceptionItem($lineForm, $checkboxLine, itemId, quantity, conditioningId, annotation) {
    let reduction = $checkboxLine.attr('data-reduction-percentage');
    if (reduction === '' || reduction === undefined) reduction = 0;
    const taxId = $checkboxLine.attr('data-tax-id');
    $lineForm.attr('data-item-id', itemId);
    $lineForm.attr('data-non-compliant', $checkboxLine.attr('data-non-compliant'));

    const alreadyPresent = $('.purchase-item-attribute').filter((_index, input) => $(input).val() === JSON.stringify([itemId])).length;
    if (!alreadyPresent) $lineForm.find('.purchase-item-attribute').val(JSON.stringify([itemId]));
    $lineForm.find('.form-field .invoice-quantity').val(quantity);
    $lineForm.find('.form-field .invoice-unit-amount').val($checkboxLine.find('.item-value.unit-cost').text());
    $lineForm.find('.form-field .invoice-discount-percentage').val(reduction);
    $lineForm.find('.form-field .pre-tax-invoice-total').val($checkboxLine.find('.item-value.total-except-taxes').text());
    const $variant = $lineForm.find('.form-field .invoice-variant').first();
    setSelector($variant, $checkboxLine.find('.variant').attr('data-id'), () => {
        disableSelectorInput($variant);
        $lineForm.find('.form-field .invoice-quantity').trigger('change');
    });
    const $conditioning = $lineForm.find('.invoice-conditioning').first();
    setSelector($conditioning, conditioningId, () => {
        disableSelectorInput($conditioning);
        $conditioning.trigger('selector:change');
    });
    $lineForm.find('.form-field .purchase_invoice_items_activity_budget .selector-search').first().selector('value', $checkboxLine.attr('data-activity-budget-id'));
    $lineForm.find('.form-field .purchase_invoice_items_team .selector-search').first().selector('value', $checkboxLine.attr('data-team-id'));
    $lineForm.find('.annotation-logo .annotation-field').trigger('click');
    $lineForm.find('.annotation-section .annotation').val(annotation);
    $lineForm.find('.form-field .supplier-ref-value').text($checkboxLine.attr('data-supplier-ref'));
    $lineForm.find('.form-field .supplier-ref-block').removeClass('hidden');

    const $vat = $lineForm.find('.form-field .vat-total');
    $vat.val(taxId || $lineForm.find('.form-field .vat-total option:first').val()).change();
    setTimeout(() => $('.form-field .invoice-total').trigger('change'), 1000);
}

function fillPurchaseOrderItem($lineForm, $checkboxLine, itemId, quantity, conditioningId, annotation) {
    const variantType = $checkboxLine.attr('data-variant-type');
    $lineForm.find('.purchase-item-attribute').val(itemId);
    const $conditioning = $lineForm.find('.reception-conditionning').first();
    const $variant = $lineForm.find('.item-block-role .parcel-item-variant').first();
    setSelector($conditioning, conditioningId, () => {
        disableSelectorInput($conditioning);
        $conditioning.trigger('selector:change');
    });
    setSelector($variant, $checkboxLine.find('.variant').attr('data-id'), () => {
        disableSelectorInput($variant);
        $lineForm.find('.form-field .invoice-quantity').trigger('change');
        $variant.trigger('selector:change', [null, null, { stayDisabled: true }]);
    });
    $lineForm.find('.hidden.purchase-item-attribute').val(itemId);
    $lineForm.find('.annotation-logo .annotation-field').trigger('click');
    $lineForm.find('.annotation-section .annotation').val(annotation);
    if (variantType === 'service' || variantType === 'cost') {
        $lineForm.find('.reception-quantity').val(quantity);
        $lineForm.find('.buttons button[data-validate="item-form"]').removeAttr('disabled');
    } else {
        $lineForm.find('.nested-fields.storing-fields:first .storing-quantifier .storing-quantity').val(quantity);
    }
}

// Adds a line of the variant type of the item, filled from the item
function createLine(checkbox, isPurchaseOrderModal) {
    const $checkboxLine = $(checkbox).closest('.item');
    const button = { service: '.row-footer .add-service', cost: '.row-footer .add-fees' }[$checkboxLine.attr('data-variant-type')] || '.row-footer .add-merchandise';
    $(button).find('.add_fields').trigger('click');

    const $lineForm = $('table.list .nested-fields .nested-item-form:last:visible');
    const itemId = $(checkbox).attr('data-id');
    const quantity = $checkboxLine.find('.item-value.quantity-to-fill').text();
    const conditioningId = $checkboxLine.attr('data-conditioning-unit-id');
    const annotation = $checkboxLine.attr('data-annotation');
    $lineForm.attr('data-item-id', itemId);
    $lineForm.attr('data-non-compliant', $checkboxLine.attr('data-non-compliant'));
    if (isPurchaseOrderModal === 'true') {
        fillPurchaseOrderItem($lineForm, $checkboxLine, itemId, quantity, conditioningId, annotation);
    } else {
        fillReceptionItem($lineForm, $checkboxLine, itemId, quantity, conditioningId, annotation);
    }
    ['equipment', 'team', 'project_budget', 'activity_budget'].forEach((name) => {
        $lineForm.find(`input[data-remember="${name}"]`).first().selector('value', $checkboxLine.attr(`data-${name.replace('_', '-')}-id`));
    });
    $lineForm.find('.no-reconciliate-item-state').addClass('hidden');
    $lineForm.find('.reconciliate-item-state').removeClass('hidden');
    const $line = $lineForm.parent('.nested-fields');
    $line.data('_iceberg').bindSelectorsInitialization(() => $line.data('_iceberg').setCocoonFormSubmitable());
}

// Marks the order of the item to be closed with the reception
function closeOrderUpdate($checkbox, $formContainer) {
    const $order = $checkbox.closest('.model');
    if ($order.find('.close-purchase-order input[type="radio"][value="true"]').is(':checked')) {
        $formContainer.find('.purchase-order-to-close-id').val($order.find('.model-checkbox').attr('data-id'));
    }
}

function validate($content) {
    const displayed = displayedItemIds();
    $content.find('.item-checkbox:checked').each((index, checkbox) => {
        const isPurchaseOrderModal = $(checkbox).closest('.modal-content').find('#is-purchase-orders').val();
        if (!displayed.includes($(checkbox).attr('data-id'))) {
            createLine(checkbox, isPurchaseOrderModal);
            if (index === 0 && isPurchaseOrderModal === 'false') {
                $('#purchase_invoice_responsible_id').first().selector('value', $(checkbox).closest('.item').attr('data-responsible-id'));
            }
        }
        if (isPurchaseOrderModal === 'true') {
            const itemId = $(checkbox).data('id');
            closeOrderUpdate($(checkbox), $(`table.list .nested-fields .nested-item-form[data-item-id='${itemId}']`));
        }
    });
    displayed.forEach((id) => {
        const $checkbox = $content.find(`.item-checkbox[data-id=${id}]`);
        if ($checkbox.length && !$checkbox.prop('checked')) {
            $(`.nested-fields .nested-item-form[data-item-id='${id}']`).closest('tbody').find('a.remove-item').click();
        }
    });
    refreshState();
}

// Opens the reconciliation modal of the given form
export function openReconciliationModal($form) {
    return Modal.open('#purchase_process_reconciliation', modalContent($form)).then((modal) => {
        const content = modal.getContent().get(0);
        const root = content.querySelector('.purchase-orders');
        delegateListener(root, 'click', '.item-checkbox', (event) => syncState(event.target.closest('.model'), $form));
        delegateListener(root, 'click', '.model-checkbox', (event) => {
            const container = event.target.closest('.model');
            container.querySelectorAll('.item-checkbox').forEach((checkbox) => { checkbox.checked = event.target.checked; });
            syncState(container, $form);
        });
        displayedItemIds().forEach((id) => {
            const checkbox = content.querySelector(`.item input[type='checkbox'][data-id='${id}']`);
            if (checkbox) {
                checkbox.checked = true;
                syncState(checkbox.closest('.model'), $form);
            }
        });
        modal.getContent().find('.valid-modal').on('click', () => {
            validate(modal.getContent());
            modal.close();
        });
        return modal;
    });
}
