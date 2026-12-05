import { Controller } from '@hotwired/stimulus';
import { hide, on, show } from 'lib/dom';

// Workers list: when several workers are checked, shows the button creating a
// worker group with them (former backend/workers.js)
export default class extends Controller {
    connect() {
        this.unbind = on(document, 'change', '#workers-list td > input[data-list-selector], #workers-list th.list-selector', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const checked = [...document.querySelectorAll('#workers-list td > input[data-list-selector]:checked')];
        if (checked.length > 1) {
            show(this.element);
            const ids = checked.map((element) => element.value);
            document.querySelectorAll('.create-worker-group-btn').forEach((button) => button.setAttribute('href', `/backend/worker_groups/new?worker_ids=${ids}`));
        } else {
            hide(this.element);
        }
    }
}
