import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { disableSelectorInput } from 'lib/reconciliation';

// Reception form: stocks of the received variants in their storages, storage
// lines of the items and reconciliation state checkbox (former
// backend/receptions.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbinds = [
            onJQueryEvents(this.element, 'keyup change', (event) => this.quantityChanged($(event.currentTarget)), '.nested-fields .item-form__role .storing-quantifier .storing-quantity'),
            onJQueryEvents(this.element, 'selector:change', (event) => this.variantChanged($(event.currentTarget)), '.parcel-item-variant.selector-search'),
            onJQueryEvents(this.element, 'selector:change', (event) => this.storageChanged($(event.currentTarget)), '.parcel-item-storage.selector-search'),
            onJQueryEvents(this.element, 'cocoon:after-insert', (_event, row) => this.storageAdded($(row)), '.storing-row'),
            onJQueryEvents(this.element, 'cocoon:after-remove', (event) => this.recomputeTotalQuantity($(event.currentTarget).closest('.nested-item-form')), '.storing-row'),
            // Storage lines get the unit name of their item
            onJQueryEvents(this.element, 'cocoon:after-insert', (_event, inserted) => {
                if (!inserted || !$(inserted).hasClass('storing-fields')) return;
                const unitName = $(inserted).closest('.item-block__storing').find('.storage-unit-name').first().text();
                $(inserted).find('.storage-unit-name').text(unitName);
            }),
            onJQueryEvents(this.element, 'change', (event) => {
                $(event.target).val($(event.target).is(':checked') ? 'accepted' : 'to_reconciliate');
            }, '#reception_reconciliation_state'),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    totalQuantity($form) {
        const $ = window.jQuery;
        return $form.find('.storing-fields').toArray().reduce((total, storing) => {
            const quantity = ($(storing).find('.storing-quantity').val() || 0) * ($(storing).find('[data-coefficient]').data('coefficient') || 0);
            return total + parseFloat(quantity);
        }, 0);
    }

    recomputeTotalQuantity($form) {
        const currentStock = parseFloat($form.find('.merchandise-total-current-stock .stock-value').text());
        const newStock = currentStock + parseFloat(this.totalQuantity($form));
        const $total = $form.find('.merchandise-total-stock-after-reception .stock-value');
        const received = (newStock - currentStock).toFixed(2);
        $total.data('interpolate-data-attribute', received);
        $total.attr('data-interpolate-data-attribute', received);
        $total.text(newStock.toFixed(2));
    }

    updateStockAfterReception($storage) {
        const quantity = $storage.find('.storing-quantity').val() || 0;
        const currentStock = $storage.find('.merchandise-current-stock .stock-value').text();
        const coefficient = $storage.find('[data-coefficient]').data('coefficient');
        $storage.find('.merchandise-stock-after-reception .stock-value').text((parseFloat(quantity * coefficient) + parseFloat(currentStock)).toFixed(2));
    }

    quantityChanged($input) {
        const $form = $input.closest('.nested-item-form');
        const $storage = window.jQuery($input.closest('.nested-fields').find('.parcel-item-storage.selector-search').get(0));
        if ($form.find('[data-coefficient]').data('coefficient') && $storage.selector('value')) {
            this.updateStockAfterReception($storage.closest('.nested-fields'));
            this.recomputeTotalQuantity($form);
        }
    }

    storageChanged($selector) {
        const $ = window.jQuery;
        const $form = $selector.closest('.nested-item-form');
        const $storage = $selector.closest('.nested-fields');
        const storageId = $selector.selector('value');
        const variantId = $($form.find('.parcel-item-variant.selector-search').get(0)).selector('value');
        if (!variantId || !storageId) return;
        $.getJSON(`/backend/product_nature_variants/${variantId}/storage_detail`, { storage_id: storageId }, (data) => {
            $storage.find('.merchandise-current-stock .stock-value').text(parseFloat(data.quantity).toFixed(2));
            $storage.find('.stock-unit').text(data.unit);
            $selector.data('storage-name', data.name);
            $selector.attr('data-storage-name', data.name);
            this.updateStockAfterReception($storage);
            this.recomputeTotalQuantity($form);
        });
    }

    variantChanged($selector) {
        const $ = window.jQuery;
        const $form = $selector.closest('.nested-item-form');
        const $conditioning = $form.find('.reception-conditionning').first();
        $.getJSON(`/backend/product_nature_variants/${$selector.selector('value')}/detail`, (data) => {
            if (data.is_equipment) {
                $conditioning.selector('value', data.default_unit_id, () => {
                    disableSelectorInput($conditioning);
                    $conditioning.trigger('selector:change');
                });
            }
            $form.find('.storing-quantity').each((_index, input) => this.fillQuantity($(input)));
            $form.find('.stock-unit').text(data.default_unit_name);
            $form.find('.merchandise-total-current-stock .stock-value').text(parseFloat(data.default_unit_stock).toFixed(2));
            $form.find('.storing-quantity').trigger('change');
            $form.find('input.parcel-item-storage').trigger('selector:change');
        });
    }

    storageAdded($row) {
        $row.closest('.nested-item-form').find('[data-filter-unroll]').trigger('selector:change');
        this.fillQuantity($row.find('.storing-quantity'));
    }

    // Sets 1 to an empty quantity
    fillQuantity($input) {
        if ($input.val() === '0' || $input.val() === '') $input.val(1);
        $input.trigger('change');
    }
}
