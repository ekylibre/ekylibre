import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Element marked valid when the numerical value of its descendant given by
// data-check-positive is positive, invalid when negative (former calcul.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'keyup change', () => this.update());
        this.update();
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const element = window.jQuery(this.element);
        const value = element.find(element.data('check-positive')).numericalValue();
        element.toggleClass('invalid', value < 0);
        element.toggleClass('valid', value > 0);
    }
}
