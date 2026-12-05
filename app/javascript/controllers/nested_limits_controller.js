import { Controller } from '@hotwired/stimulus';
import { toggle } from 'lib/dom';

// Nested associations with a minimum (data-association-insertion-minimum: no
// remove links at the minimum) and/or a maximum
// (data-association-insertion-maximum: no add links at the maximum) number
// of items (former cocoon_ext.js)
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        ['cocoon:after-remove', 'cocoon:after-insert'].forEach((name) => this.element.addEventListener(name, this.update));
        this.update();
    }

    disconnect() {
        ['cocoon:after-remove', 'cocoon:after-insert'].forEach((name) => this.element.removeEventListener(name, this.update));
    }

    update() {
        const { associationInsertionMinimum: minimum, associationInsertionMaximum: maximum } = this.element.dataset;
        if (minimum !== undefined) {
            const count = this.element.querySelectorAll('.nested-fields').length;
            toggle(this.element.querySelectorAll(':scope > .nested-fields .nested-remove'), count > parseInt(minimum, 10));
        }
        if (maximum !== undefined) {
            const count = this.element.querySelectorAll(':scope > .nested-fields').length;
            toggle(this.element.querySelectorAll(':scope > .links'), count < parseInt(maximum, 10));
        }
    }
}
