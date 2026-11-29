import { Controller } from '@hotwired/stimulus';
import { numericalValue } from 'lib/calcul';
import { on, query } from 'lib/dom';

// Element marked valid when the numerical value of its descendant given by
// data-check-positive is positive, invalid when negative (former calcul.js)
export default class extends Controller {
    connect() {
        this.unbind = on(this.element, 'keyup change', () => this.update());
        this.update();
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const value = numericalValue(query(this.element.dataset.checkPositive, this.element)[0]);
        this.element.classList.toggle('invalid', value < 0);
        this.element.classList.toggle('valid', value > 0);
    }
}
