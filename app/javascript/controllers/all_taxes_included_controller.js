import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// "All taxes included" check box of the catalog item form, switching the
// form style (former backend/catalog_prices.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => {
            this.element.closest('.catalog-items-form')?.classList.toggle('catalog-items-form--all-taxes', this.element.checked);
        });
    }

    disconnect() {
        this.unbind();
    }
}
