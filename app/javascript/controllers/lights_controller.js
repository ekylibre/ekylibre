import { Controller } from '@hotwired/stimulus';

// Adds traffic lights next to an input, in its closest container matching the
// data-lights selector (former backend/lights.js)
export default class extends Controller {
    connect() {
        const container = this.element.closest(this.element.dataset.lights);
        if (!container || container.querySelector(':scope > .lights')) return;
        container.insertAdjacentHTML('beforeend',
            "<span class='lights'><span class='go'></span><span class='caution'></span><span class='stop'></span></span><span class='lights-message'></span>");
    }
}
