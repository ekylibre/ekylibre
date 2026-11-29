import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Purchase order or invoice form (kind value: purchase_order or
// purchase_invoice): totals, stocks, base unit amounts, supplier payment
// delay and fixed assets of invoice items (former backend/purchases.js,
// backend/purchase_orders.js and backend/purchase_invoices.js)
export default class extends Controller {
    static values = { kind: String };

    connect() {
        const kind = this.kindValue;
        const unitAmount = `.${kind}_items_unit_pretax_amount > .field-controls > .input-group > input`;
        const baseUnitAmount = `.${kind}_items_base_unit_amount > .field-controls > .input-group > input`;
        this.unbinds = [
            onJQueryEvents(this.element, 'keyup change', (event) => this.quantityChanged(this.jq(event.currentTarget)), '.nested-fields .form-field .purchase_order_items_conditioning_quantity .order-quantity'),
            onJQueryEvents(this.element, 'selector:change', (event) => this.variantChanged(this.jq(event.currentTarget)), '.order-variant.selector-search, .invoice-variant.selector-search'),
            onJQueryEvents(this.element, 'input unit-value:change', (event) => {
                const input = this.jq(event.currentTarget);
                this.jq(event.currentTarget.closest('tr')).find(baseUnitAmount).val((input.val() / input.data().coeff).toFixed(2));
            }, unitAmount),
            onJQueryEvents(this.element, 'selector:change', (event) => {
                const input = event.currentTarget;
                window.jQuery.getJSON('/backend/sales/conditioning_ratio', { id: input.value }, (data) => {
                    const row = this.jq(input).closest('tr');
                    let coeff = 1;
                    if (data.coeff && data.coeff !== 1) {
                        coeff = data.coeff;
                        row.find('.unitary-quantity').show();
                    }
                    const amount = row.find(unitAmount).data('coeff', coeff);
                    row.find(baseUnitAmount).val((amount.val() / coeff).toFixed(2));
                });
            }, `.${kind}_items_conditioning_unit > .field-controls > .selector > .selector-value`),
            onJQueryEvents(this.element, 'iceberg:validated cocoon:after-remove', () => this.computeTotals()),
            onJQueryEvents(this.element, 'click', (event) => {
                const vat = this.jq(event.target).closest('.nested-fields').find('.item-display .vat-rate').attr('data-selected-value');
                if (vat !== undefined) this.jq(event.target).closest('.nested-fields').find('.nested-item-form:visible .vat-total').val(vat).trigger('change');
            }, '.nested-fields .edit-item[data-edit="item-form"]'),
            onJQueryEvents(this.element, 'selector:change', (event) => {
                const supplierId = this.jq(event.currentTarget).parent().find('.selector-value').val();
                window.jQuery.ajax({
                    url: `/backend/entities/${supplierId}.json`,
                    success: (data) => this.jq('#purchase_invoice_payment_delay').val(data.supplier_payment_delay),
                });
            }, 'input#purchase_invoice_supplier_id'),
        ];
        if (kind === 'purchase_invoice') this.connectInvoice();
        // Remembers the VAT of each order item to restore it on edition
        if (kind === 'purchase_order') {
            this.unbinds.push(onJQueryEvents(this.element, 'click', () => {
                this.jq('.nested-fields.purchase-order-items .item-display', this.element).each((_index, item) => {
                    const selected = this.jq(item).parent().find('.nested-item-form select.vat-total option:selected').val();
                    this.jq(item).find('.vat-rate').attr('data-selected-value', selected);
                });
            }, '.btn[data-validate="item-form"]'));
        }
    }

    connectInvoice() {
        const $ = window.jQuery;
        // Parcel items of the reconciled items, indexed like their item
        $('.nested-fields.purchase-invoice-items', this.element).each((index, item) => {
            const field = $(item).find('input[name="purchase_invoice[items_attributes][RECORD_ID][parcels_purchase_invoice_items]"]');
            field.attr('name', `purchase_invoice[items_attributes][${index}][parcels_purchase_invoice_items]`);
            field.attr('id', `purchase_invoice_items_attributes_${index}_parcels_purchase_invoice_items`);
        });
        const table = this.element.querySelector('table.list');
        if (table) this.unbinds.push(onJQueryEvents(table, 'cocoon:after-insert', (_event, inserted) => this.itemInserted(inserted)));
        this.unbinds.push(
            onJQueryEvents(this.element, 'click', (event) => {
                $('.nested-fields.purchase-invoice-items .item-display', this.element).each((_index, item) => {
                    const values = ['.pretax-amount-column label.amount-excluding-taxes', '.total-column label.amount-including-taxes', '.total-column label.vat-rate'].map((selector) => $(item).find(selector).text());
                    if (values.includes('??????')) return;
                    $(item).find('.vat-rate').attr('data-selected-value', $(item).parent().find('.nested-item-form select.vat-total option:selected').val());
                });
                const fields = $(event.target).closest('.merchandise').find('.fixed-asset-fields');
                ['.purchase_invoice_items_fixed', '.purchase_invoice_items_preexisting_asset'].forEach((selector) => {
                    fields.find(`${selector} input[type="checkbox"]`).prop('checked', false).trigger('change');
                });
                fields.find('.purchase_invoice_items_depreciable_product .selector-value, .purchase_invoice_items_fixed_asset .selector-value, .purchase_invoice_items_fixed_asset_stopped_on input').val('');
            }, '.btn[data-validate="item-form"]'),
            onJQueryEvents(this.element, 'change', (event) => {
                const checkbox = $(event.target);
                checkbox.closest('.fixed-asset-fields').find('.assets').css('display', checkbox.is(':checked') ? 'block' : 'none');
            }, '.nested-item-form .fixed-asset-fields .purchase_invoice_items_fixed input[type="checkbox"]'),
            onJQueryEvents(this.element, 'change', (event) => {
                const checkbox = $(event.target);
                const assets = checkbox.closest('.assets');
                assets.find('.existing_asset').css('display', checkbox.is(':checked') ? 'block' : 'none');
                assets.find('.new_asset').css('display', checkbox.is(':checked') ? 'none' : 'block');
            }, '.nested-item-form .fixed-asset-fields .purchase_invoice_items_preexisting_asset input[type="checkbox"]'),
        );
    }

    // Inserted items get unique ids and names. In prefilled mode, the variant
    // of the new items can be chosen.
    itemInserted(inserted) {
        const $ = window.jQuery;
        if (inserted !== undefined) {
            const item = $(inserted);
            const newId = item.html().match(/\[(\d+)\]/)[1] || new Date().getTime();
            item.attr('id', `new_reception_${newId}`);
            item.find('input, select').each((_index, input) => {
                if (input.id) input.id = input.id.replace(/[0-9]+/, newId);
                const name = $(input).attr('name');
                if (name) $(input).attr('name', name.replace(/[0-9]+/, newId));
            });
            const parcels = item.find('#purchase_invoice_items_attributes_RECORD_ID_parcels_purchase_invoice_items');
            parcels.attr('name', parcels.attr('name').replace('RECORD_ID', newId));
            parcels.attr('id', parcels.attr('id').replace('RECORD_ID', newId));
        }
        if (new URLSearchParams(window.location.search).get('mode') === 'prefilled' && $(this.element).closest('#new_purchase_invoice').length) {
            document.querySelectorAll("input[data-selector-id='purchase_item_variant_id']").forEach((input) => {
                if (input.value === '') input.disabled = false;
            });
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    jq(...args) {
        return window.jQuery(...args);
    }

    quantityChanged(input) {
        const form = input.closest('.nested-item-form');
        const coefficient = form.find('[data-coefficient]').data('coefficient');
        const quantity = input.val();
        let stock = parseFloat(form.find('.merchandise-current-stock .stock-value').text());
        if (coefficient && quantity.length !== 0) stock += parseFloat(quantity) * coefficient;
        form.find('.merchandise-stock-after-purchase .stock-value').text(stock.toFixed(2));
    }

    variantChanged(selector) {
        const form = selector.closest('.nested-item-form');
        window.jQuery.getJSON(`/backend/product_nature_variants/${selector.selector('value')}/detail`, (data) => {
            form.find('.merchandise-current-stock .stock-value').text(data.default_unit_stock);
            form.find('.stock-unit').text(data.default_unit_name);
            const quantity = form.find('.order-quantity, .invoice-quantity');
            if (quantity.val() === '0' || quantity.val() === '') quantity.val(1);
            quantity.trigger('change');
        });
    }

    computeTotals() {
        const sum = (selector) => this.jq(selector, this.element).toArray().reduce((total, input) => total + parseFloat(input.value), 0).toFixed(2);
        const pretaxAmount = sum('.nested-fields .pre-tax-invoice-total-controls input');
        const amount = sum('.nested-fields .invoice-total-controls input');
        this.jq('.total-except-tax .total-value', this.element).text(pretaxAmount);
        this.jq('.purchase-total .total-value', this.element).text(amount);
        this.jq('.vat-total .total-value', this.element).text((amount - pretaxAmount).toFixed(2));
    }
}
