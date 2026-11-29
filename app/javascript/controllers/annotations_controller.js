import { Controller } from '@hotwired/stimulus';
import { hide, on, query, show } from 'lib/dom';

// Links of the page showing the annotation field given by data-annotate,
// looked for in the closest data-use-closest element (former backend/trade.js)
export default class extends Controller {
    connect() {
        this.unbind = on(this.element, 'click', 'a[data-annotate]', (event, link) => {
            event.preventDefault();
            event.stopPropagation();
            const scope = link.dataset.useClosest ? link.closest(link.dataset.useClosest) : document.documentElement;
            hide(link);
            const annotations = scope ? query(link.dataset.annotate, scope) : [];
            show(annotations);
            annotations.forEach((annotation) => annotation.querySelectorAll('textarea').forEach((textarea) => {
                textarea.focus();
                window.autosize(textarea);
            }));
        });
    }

    disconnect() {
        this.unbind();
    }
}
