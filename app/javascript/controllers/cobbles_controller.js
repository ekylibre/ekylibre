import { Controller } from '@hotwired/stimulus';
import Sortable from 'sortablejs';
import { dispatch } from 'lib/dom';
import http from 'lib/http';

// Cobbles of a show page, reordered by dragging their title (SortableJS);
// the order is saved to the data-cobbles URL (former cobblers.js)
export default class extends Controller {
    connect() {
        const body = this.element.querySelector(':scope > .cobbles-body');
        if (!body) return;
        this.sortable = Sortable.create(body, {
            handle: '.cobble-title',
            draggable: '.cobble',
            ghostClass: 'cobble-placeholder',
            onEnd: (event) => {
                if (event.from === event.to && event.oldIndex === event.newIndex) return;
                dispatch(window, 'resize');
                const order = new URLSearchParams();
                body.querySelectorAll(':scope > .cobble').forEach((cobble) => order.append('order[]', cobble.id));
                http.request({ method: 'patch', url: this.element.dataset.cobbles, data: order });
            },
        });
    }

    disconnect() {
        if (this.sortable) this.sortable.destroy();
    }
}
