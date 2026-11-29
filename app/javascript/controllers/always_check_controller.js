import { Controller } from '@hotwired/stimulus';

// Checkbox that, when checked, checks and disables another one
// (former checker.js, data-always-check attribute)
export default class extends Controller {
    static values = { selector: String };

    connect() {
        this.update = this.update.bind(this);
        this.element.addEventListener('change', this.update);
    }

    disconnect() {
        this.element.removeEventListener('change', this.update);
    }

    update() {
        const checked = this.element.checked;
        document.querySelectorAll(this.selectorValue).forEach((target) => {
            target.disabled = checked;
            if (checked) target.checked = true;
        });
    }
}
