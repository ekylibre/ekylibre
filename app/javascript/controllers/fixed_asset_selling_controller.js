import { Controller } from '@hotwired/stimulus';
import { showModal } from 'lib/ekylibre_modal';

// Selling modal of a fixed asset: the "sold" state of the state bar opens it
// when the asset has no sale yet, a sale item must be chosen to submit it
// (former backend/fixed_assets.js)
export default class extends Controller {
    connect() {
        this.soldStates = [...document.querySelectorAll("a.state-bar__state[data-name='fixed_asset_sold']")];
        this.onSold = (event) => {
            if (this.element.dataset.saleId) return;
            event.preventDefault();
            event.stopPropagation();
            showModal(this.element);
        };
        this.soldStates.forEach((state) => state.addEventListener('click', this.onSold));
        this.select = this.element.querySelector('select#fixed_asset_sale_item_id');
        this.onSelect = () => this.element.querySelectorAll('#submit-form').forEach((button) => { button.disabled = !this.select.value; });
        if (this.select) this.select.addEventListener('change', this.onSelect);
    }

    disconnect() {
        this.soldStates.forEach((state) => state.removeEventListener('click', this.onSold));
        if (this.select) this.select.removeEventListener('change', this.onSelect);
    }

    submit() {
        const select = document.querySelector('select#fixed_asset_sale_item_id');
        const form = this.element.querySelector('form');
        if (select && select.value && form) form.requestSubmit();
    }
}
