import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';

// Validation link of the new inventory form, following the achievement date,
// financial year and product nature category fields (former
// backend/inventories.js)
const FIELDS = '#inventory_achieved_at, .inventory_financial_year .selector-value, .inventory_product_nature_category .selector-value';

export default class extends Controller {
    connect() {
        this.unbind = on(document, 'selector:change input', FIELDS, () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const value = (selector) => (document.querySelector(selector) || {}).value;
        const achievedAt = value('#inventory_achieved_at');
        const financialYearId = value('.inventory_financial_year .selector-value');
        const natureCategoryId = value('.inventory_product_nature_category .selector-value');
        let url = natureCategoryId ? `/backend/inventories/new?product_nature_category_id=${natureCategoryId}` : '/backend/inventories/new?product_nature_category=all';
        url += financialYearId ? `&financial_year_id=${financialYearId}` : '';
        url += achievedAt ? `&achieved_at=${achievedAt}` : '';
        this.element.setAttribute('href', url);
    }
}
