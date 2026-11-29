import { Controller } from '@hotwired/stimulus';

// Element whose value is calculated from other ones (data-use, see
// lib/calcul): marked for automatic recalculation (former calcul.js, whose
// test of the elements used by a calculation always passed)
export default class extends Controller {
    connect() {
        this.element.setAttribute('data-auto-calculate', 'true');
    }
}
