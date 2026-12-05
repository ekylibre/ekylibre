import { Controller } from '@hotwired/stimulus';
import { Popover } from 'bootstrap';

// Bootstrap popovers (former simple_calendar.js): elements with data-content
// show it on hover, other elements (data-bs-toggle="popover") show the content
// of the element their href targets on click.
export default class extends Controller {
    connect() {
        const options = { placement: 'bottom', container: '#wrap', html: true };
        if (this.element.hasAttribute('data-content')) {
            this.popover = new Popover(this.element, { ...options, trigger: 'hover', content: this.element.dataset.content });
        } else {
            const target = document.querySelector(this.element.getAttribute('href'));
            this.popover = new Popover(this.element, { ...options, trigger: 'click', content: target ? target.innerHTML : '' });
        }
    }

    disconnect() {
        if (this.popover) this.popover.dispose();
    }
}
