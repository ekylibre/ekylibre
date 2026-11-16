import { Controller } from '@hotwired/stimulus';

// Container whose [data-triggerable] part is folded by its i[data-trigger]
// icon (former form/toggle.js, outgoing payment lists)
export default class extends Controller {
    toggle(event) {
        const icon = event.target.closest('i[data-trigger]');
        if (!icon || !this.element.contains(icon)) return;
        const $ = window.jQuery;
        $(icon).toggleClass('plus');
        $(this.element).find('[data-triggerable]').slideToggle();
    }
}
