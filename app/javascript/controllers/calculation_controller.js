import { Controller } from '@hotwired/stimulus';

// Element whose value is calculated from other ones (data-use, see
// lib/calcul): marked for automatic recalculation (former calcul.js)
export default class extends Controller {
    connect() {
        const element = window.jQuery(this.element);
        if (element.isCalculationResult()) {
            element.attr('data-auto-calculate', 'true');
        } else {
            element.removeAttr('data-auto-calculate');
        }
    }
}
