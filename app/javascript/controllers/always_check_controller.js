import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Checkbox that, when checked, checks and disables another one
// (former checker.js, data-always-check attribute)
export default class extends Controller {
    static values = { selector: String };

    connect() {
        // change events may be triggered by legacy scripts with jQuery
        this.unbind = onJQueryEvents(this.element, 'change', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const checked = this.element.checked;
        document.querySelectorAll(this.selectorValue).forEach((target) => {
            target.disabled = checked;
            if (checked) target.checked = true;
        });
    }
}
