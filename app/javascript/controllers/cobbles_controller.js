import { Controller } from '@hotwired/stimulus';
import Sortable from 'sortablejs';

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
                const $ = window.jQuery;
                $(window).trigger('resize');
                const order = [...body.querySelectorAll(':scope > .cobble')].map((cobble) => cobble.id);
                $.ajax({ url: this.element.dataset.cobbles, type: 'patch', data: { order } });
            },
        });
    }

    disconnect() {
        if (this.sortable) this.sortable.destroy();
    }
}
