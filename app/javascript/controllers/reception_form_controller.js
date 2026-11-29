import { Controller } from '@hotwired/stimulus';
import { nestedItem } from 'lib/nested_fields';
import { dispatchSelector, selectorFor } from 'lib/selector';
import { data, dispatch, on } from 'lib/dom';
import http from 'lib/http';

// Reception form: stocks of the received variants in their storages, storage
// lines of the items and reconciliation state checkbox (former
// backend/receptions.js)
const one = (root, selector) => (root ? root.querySelector(selector) : null);
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const setText = (root, selector, text) => all(root, selector).forEach((element) => { element.textContent = text; });

export default class extends Controller {
    connect() {
        this.unbinds = [
            on(this.element, 'keyup change', '.nested-fields .item-form__role .storing-quantifier .storing-quantity', (_event, input) => this.quantityChanged(input)),
            on(this.element, 'selector:change', '.parcel-item-variant.selector-search', (_event, input) => this.variantChanged(input)),
            on(this.element, 'selector:change', '.parcel-item-storage.selector-search', (_event, input) => this.storageChanged(input)),
            on(this.element, 'cocoon:after-insert', '.storing-row', (event) => {
                const row = nestedItem(event);
                if (row) this.storageAdded(row);
            }),
            on(this.element, 'cocoon:after-remove', '.storing-row', (_event, row) => this.recomputeTotalQuantity(row.closest('.nested-item-form'))),
            // Storage lines get the unit name of their item
            on(this.element, 'cocoon:after-insert', (event) => {
                const inserted = nestedItem(event);
                if (!inserted || !inserted.classList.contains('storing-fields')) return;
                const unit = one(inserted.closest('.item-block__storing'), '.storage-unit-name');
                setText(inserted, '.storage-unit-name', unit ? unit.textContent : '');
            }),
            on(this.element, 'change', '#reception_reconciliation_state', (event) => {
                event.target.value = event.target.checked ? 'accepted' : 'to_reconciliate';
            }),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    totalQuantity(form) {
        return all(form, '.storing-fields').reduce((total, storing) => {
            const quantity = ((one(storing, '.storing-quantity') || {}).value || 0) * (data(one(storing, '[data-coefficient]'), 'coefficient') || 0);
            return total + parseFloat(quantity);
        }, 0);
    }

    recomputeTotalQuantity(form) {
        if (!form) return;
        const currentStock = parseFloat((one(form, '.merchandise-total-current-stock .stock-value') || {}).textContent);
        const newStock = currentStock + parseFloat(this.totalQuantity(form));
        const received = (newStock - currentStock).toFixed(2);
        all(form, '.merchandise-total-stock-after-reception .stock-value').forEach((total) => {
            total.setAttribute('data-interpolate-data-attribute', received);
            total.textContent = newStock.toFixed(2);
        });
    }

    updateStockAfterReception(storage) {
        const quantity = (one(storage, '.storing-quantity') || {}).value || 0;
        const currentStock = (one(storage, '.merchandise-current-stock .stock-value') || {}).textContent;
        const coefficient = data(one(storage, '[data-coefficient]'), 'coefficient');
        setText(storage, '.merchandise-stock-after-reception .stock-value', (parseFloat(quantity * coefficient) + parseFloat(currentStock)).toFixed(2));
    }

    quantityChanged(input) {
        const form = input.closest('.nested-item-form');
        const storage = one(input.closest('.nested-fields'), '.parcel-item-storage.selector-search');
        if (data(one(form, '[data-coefficient]'), 'coefficient') && storage && selectorFor(storage).value()) {
            this.updateStockAfterReception(storage.closest('.nested-fields'));
            this.recomputeTotalQuantity(form);
        }
    }

    storageChanged(selector) {
        const form = selector.closest('.nested-item-form');
        const storage = selector.closest('.nested-fields');
        const storageId = selectorFor(selector).value();
        const variant = one(form, '.parcel-item-variant.selector-search');
        const variantId = variant ? selectorFor(variant).value() : null;
        if (!variantId || !storageId) return;
        http.get(`/backend/product_nature_variants/${variantId}/storage_detail`, { params: { storage_id: storageId } }).then(({ data: detail }) => {
            setText(storage, '.merchandise-current-stock .stock-value', parseFloat(detail.quantity).toFixed(2));
            setText(storage, '.stock-unit', detail.unit);
            selector.setAttribute('data-storage-name', detail.name);
            this.updateStockAfterReception(storage);
            this.recomputeTotalQuantity(form);
        });
    }

    variantChanged(selector) {
        const form = selector.closest('.nested-item-form');
        const conditioning = one(form, '.reception-conditionning');
        http.get(`/backend/product_nature_variants/${selectorFor(selector).value()}/detail`).then(({ data: detail }) => {
            // The former call gave its callback as the events flag: the
            // callback never ran, the conditioning stays editable
            if (detail.is_equipment && conditioning) selectorFor(conditioning).value(detail.default_unit_id);
            all(form, '.storing-quantity').forEach((input) => this.fillQuantity(input));
            setText(form, '.stock-unit', detail.default_unit_name);
            setText(form, '.merchandise-total-current-stock .stock-value', parseFloat(detail.default_unit_stock).toFixed(2));
            all(form, '.storing-quantity').forEach((input) => dispatch(input, 'change'));
            all(form, 'input.parcel-item-storage').forEach((input) => dispatchSelector(input, 'selector:change'));
        });
    }

    storageAdded(row) {
        all(row.closest('.nested-item-form'), '[data-filter-unroll]').forEach((element) => dispatchSelector(element, 'selector:change'));
        all(row, '.storing-quantity').forEach((input) => this.fillQuantity(input));
    }

    // Sets 1 to an empty quantity
    fillQuantity(input) {
        if (input.value === '0' || input.value === '') input.value = 1;
        dispatch(input, 'change');
    }
}
