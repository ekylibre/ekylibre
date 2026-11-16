import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Validation link of the new inventory form, following the achievement date,
// financial year and product nature category fields (former
// backend/inventories.js)
const FIELDS = '#inventory_achieved_at, .inventory_financial_year .selector-value, .inventory_product_nature_category .selector-value';

export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(document, 'selector:change input', () => this.update(), FIELDS);
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const achievedAt = $('#inventory_achieved_at').val();
        const financialYearId = $('.inventory_financial_year .selector-value')[0].value;
        const natureCategoryId = $('.inventory_product_nature_category .selector-value')[0].value;
        let url = natureCategoryId ? `/backend/inventories/new?product_nature_category_id=${natureCategoryId}` : '/backend/inventories/new?product_nature_category=all';
        url += financialYearId ? `&financial_year_id=${financialYearId}` : '';
        url += achievedAt ? `&achieved_at=${achievedAt}` : '';
        this.element.setAttribute('href', url);
    }
}
