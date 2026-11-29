import { Controller } from '@hotwired/stimulus';
import { showModal } from 'lib/ekylibre_modal';

// Selling modal of a fixed asset: the "sold" state of the state bar opens it
// when the asset has no sale yet, a sale item must be chosen to submit it
// (former backend/fixed_assets.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const modal = $(this.element);
        this.soldState = $("a.state-bar__state[data-name='fixed_asset_sold']");
        this.onSold = (event) => {
            if (modal.data('sale-id')) return;
            event.preventDefault();
            event.stopPropagation();
            showModal(this.element);
        };
        this.soldState.on('click', this.onSold);
        this.select = modal.find('select#fixed_asset_sale_item_id');
        this.onSelect = () => modal.find('#submit-form').prop('disabled', !this.select.val());
        this.select.on('change', this.onSelect);
    }

    disconnect() {
        this.soldState.off('click', this.onSold);
        this.select.off('change', this.onSelect);
    }

    submit() {
        const $ = window.jQuery;
        if ($('select#fixed_asset_sale_item_id').val()) $(this.element).find('form').submit();
    }
}
