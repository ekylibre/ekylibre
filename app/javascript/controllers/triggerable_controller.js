import { Controller } from '@hotwired/stimulus';
import { slideToggle } from 'lib/dom';

// Container whose [data-triggerable] part is folded by its i[data-trigger]
// icon (former form/toggle.js, outgoing payment lists)
export default class extends Controller {
    toggle(event) {
        const icon = event.target.closest('i[data-trigger]');
        if (!icon || !this.element.contains(icon)) return;
        icon.classList.toggle('plus');
        slideToggle(this.element.querySelectorAll('[data-triggerable]'));
    }
}
