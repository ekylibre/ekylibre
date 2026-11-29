import { Controller } from '@hotwired/stimulus';
import { nestedItem } from 'lib/nested_fields';
import { selectorFor } from 'lib/selector';
import { data, dispatch, isVisible, on, show } from 'lib/dom';
import http from 'lib/http';

// Purchase order or invoice form (kind value: purchase_order or
// purchase_invoice): totals, stocks, base unit amounts, supplier payment
// delay and fixed assets of invoice items (former backend/purchases.js,
// backend/purchase_orders.js and backend/purchase_invoices.js)
const one = (root, selector) => (root ? root.querySelector(selector) : null);
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const selectedVat = (root) => {
    const option = one(root, '.nested-item-form select.vat-total option:checked');
    return option ? option.value : undefined;
};

export default class extends Controller {
    static values = { kind: String };

    connect() {
        const kind = this.kindValue;
        const unitAmount = `.${kind}_items_unit_pretax_amount > .field-controls > .input-group > input`;
        const baseUnitAmount = `.${kind}_items_base_unit_amount > .field-controls > .input-group > input`;
        this.unbinds = [
            on(this.element, 'keyup change', '.nested-fields .form-field .purchase_order_items_conditioning_quantity .order-quantity', (_event, input) => this.quantityChanged(input)),
            on(this.element, 'selector:change', '.order-variant.selector-search, .invoice-variant.selector-search', (_event, input) => this.variantChanged(input)),
            on(this.element, 'input unit-value:change', unitAmount, (_event, input) => {
                all(input.closest('tr'), baseUnitAmount).forEach((base) => { base.value = (input.value / data(input, 'coeff')).toFixed(2); });
            }),
            on(this.element, 'selector:change', `.${kind}_items_conditioning_unit > .field-controls > .selector > .selector-value`, (_event, input) => {
                http.get('/backend/sales/conditioning_ratio', { params: { id: input.value } }).then(({ data: ratio }) => {
                    const row = input.closest('tr');
                    let coeff = 1;
                    if (ratio.coeff && ratio.coeff !== 1) {
                        coeff = ratio.coeff;
                        show(all(row, '.unitary-quantity'));
                    }
                    const amount = one(row, unitAmount);
                    if (amount) amount.dataset.coeff = coeff;
                    all(row, baseUnitAmount).forEach((base) => { base.value = ((amount ? amount.value : 0) / coeff).toFixed(2); });
                });
            }),
            on(this.element, 'iceberg:validated cocoon:after-remove', () => this.computeTotals()),
            on(this.element, 'click', '.nested-fields .edit-item[data-edit="item-form"]', (event) => {
                const item = event.target.closest('.nested-fields');
                const rate = one(item, '.item-display .vat-rate');
                const vat = rate ? rate.getAttribute('data-selected-value') : null;
                if (vat === null || vat === undefined) return;
                all(item, '.nested-item-form .vat-total').filter((select) => isVisible(select.closest('.nested-item-form'))).forEach((select) => {
                    select.value = vat;
                    dispatch(select, 'change');
                });
            }),
            on(this.element, 'selector:change', 'input#purchase_invoice_supplier_id', (_event, input) => {
                const value = one(input.parentElement, '.selector-value');
                http.get(`/backend/entities/${value ? value.value : ''}.json`).then(({ data: supplier }) => {
                    const delay = document.getElementById('purchase_invoice_payment_delay');
                    if (delay) delay.value = supplier.supplier_payment_delay;
                });
            }),
        ];
        if (kind === 'purchase_invoice') this.connectInvoice();
        // Remembers the VAT of each order item to restore it on edition
        if (kind === 'purchase_order') {
            this.unbinds.push(on(this.element, 'click', '.btn[data-validate="item-form"]', () => {
                all(this.element, '.nested-fields.purchase-order-items .item-display').forEach((item) => {
                    const selected = selectedVat(item.parentElement);
                    all(item, '.vat-rate').forEach((rate) => rate.setAttribute('data-selected-value', selected));
                });
            }));
        }
    }

    connectInvoice() {
        // Parcel items of the reconciled items, indexed like their item
        all(this.element, '.nested-fields.purchase-invoice-items').forEach((item, index) => {
            all(item, 'input[name="purchase_invoice[items_attributes][RECORD_ID][parcels_purchase_invoice_items]"]').forEach((field) => {
                field.setAttribute('name', `purchase_invoice[items_attributes][${index}][parcels_purchase_invoice_items]`);
                field.setAttribute('id', `purchase_invoice_items_attributes_${index}_parcels_purchase_invoice_items`);
            });
        });
        const table = this.element.querySelector('table.list');
        if (table) this.unbinds.push(on(table, 'cocoon:after-insert', (event) => this.itemInserted(nestedItem(event))));
        const setDisplay = (elements, display) => elements.forEach((element) => { element.style.display = display; });
        this.unbinds.push(
            on(this.element, 'click', '.btn[data-validate="item-form"]', (event) => {
                all(this.element, '.nested-fields.purchase-invoice-items .item-display').forEach((item) => {
                    const values = ['.pretax-amount-column label.amount-excluding-taxes', '.total-column label.amount-including-taxes', '.total-column label.vat-rate'].map((selector) => (one(item, selector) || {}).textContent);
                    if (values.includes('??????')) return;
                    all(item, '.vat-rate').forEach((rate) => rate.setAttribute('data-selected-value', selectedVat(item.parentElement)));
                });
                const merchandise = event.target.closest('.merchandise');
                const fields = all(merchandise, '.fixed-asset-fields');
                ['.purchase_invoice_items_fixed', '.purchase_invoice_items_preexisting_asset'].forEach((selector) => {
                    fields.flatMap((field) => all(field, `${selector} input[type="checkbox"]`)).forEach((checkbox) => {
                        checkbox.checked = false;
                        dispatch(checkbox, 'change');
                    });
                });
                fields.flatMap((field) => all(field, '.purchase_invoice_items_depreciable_product .selector-value, .purchase_invoice_items_fixed_asset .selector-value, .purchase_invoice_items_fixed_asset_stopped_on input')).forEach((input) => { input.value = ''; });
            }),
            on(this.element, 'change', '.nested-item-form .fixed-asset-fields .purchase_invoice_items_fixed input[type="checkbox"]', (event) => {
                const checkbox = event.target;
                setDisplay(all(checkbox.closest('.fixed-asset-fields'), '.assets'), checkbox.checked ? 'block' : 'none');
            }),
            on(this.element, 'change', '.nested-item-form .fixed-asset-fields .purchase_invoice_items_preexisting_asset input[type="checkbox"]', (event) => {
                const checkbox = event.target;
                const assets = checkbox.closest('.assets');
                setDisplay(all(assets, '.existing_asset'), checkbox.checked ? 'block' : 'none');
                setDisplay(all(assets, '.new_asset'), checkbox.checked ? 'none' : 'block');
            }),
        );
    }

    // Inserted items get unique ids and names. In prefilled mode, the variant
    // of the new items can be chosen.
    itemInserted(item) {
        if (item) {
            const match = item.innerHTML.match(/\[(\d+)\]/);
            const newId = (match && match[1]) || new Date().getTime();
            item.id = `new_reception_${newId}`;
            all(item, 'input, select').forEach((input) => {
                if (input.id) input.id = input.id.replace(/[0-9]+/, newId);
                const name = input.getAttribute('name');
                if (name) input.setAttribute('name', name.replace(/[0-9]+/, newId));
            });
            all(item, '#purchase_invoice_items_attributes_RECORD_ID_parcels_purchase_invoice_items').forEach((parcels) => {
                parcels.setAttribute('name', parcels.getAttribute('name').replace('RECORD_ID', newId));
                parcels.id = parcels.id.replace('RECORD_ID', newId);
            });
        }
        if (new URLSearchParams(window.location.search).get('mode') === 'prefilled' && this.element.closest('#new_purchase_invoice')) {
            document.querySelectorAll("input[data-selector-id='purchase_item_variant_id']").forEach((input) => {
                if (input.value === '') input.disabled = false;
            });
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    quantityChanged(input) {
        const form = input.closest('.nested-item-form');
        const coefficient = data(one(form, '[data-coefficient]'), 'coefficient');
        const quantity = input.value;
        let stock = parseFloat((one(form, '.merchandise-current-stock .stock-value') || {}).textContent);
        if (coefficient && quantity.length !== 0) stock += parseFloat(quantity) * coefficient;
        all(form, '.merchandise-stock-after-purchase .stock-value').forEach((element) => { element.textContent = stock.toFixed(2); });
    }

    variantChanged(selector) {
        const form = selector.closest('.nested-item-form');
        http.get(`/backend/product_nature_variants/${selectorFor(selector).value()}/detail`).then(({ data: detail }) => {
            all(form, '.merchandise-current-stock .stock-value').forEach((element) => { element.textContent = detail.default_unit_stock; });
            all(form, '.stock-unit').forEach((element) => { element.textContent = detail.default_unit_name; });
            all(form, '.order-quantity, .invoice-quantity').forEach((quantity, index, quantities) => {
                if (quantities[0].value === '0' || quantities[0].value === '') quantity.value = 1;
                dispatch(quantity, 'change');
            });
        });
    }

    computeTotals() {
        const sum = (selector) => all(this.element, selector).reduce((total, input) => total + parseFloat(input.value), 0).toFixed(2);
        const pretaxAmount = sum('.nested-fields .pre-tax-invoice-total-controls input');
        const amount = sum('.nested-fields .invoice-total-controls input');
        const setText = (selector, text) => all(this.element, selector).forEach((element) => { element.textContent = text; });
        setText('.total-except-tax .total-value', pretaxAmount);
        setText('.purchase-total .total-value', amount);
        setText('.vat-total .total-value', (amount - pretaxAmount).toFixed(2));
    }
}
