import { Controller } from '@hotwired/stimulus';
import { dispatch, on, slideDown, slideUp } from 'lib/dom';
import http from 'lib/http';

// Global controller (on the layout body): side menu (small screens), help
// panel, kujaku filters and snippets are shown or collapsed; the state of the
// last three is saved with a request to the link (former ui.js)
function save(link, collapsed) {
    http.post(link.getAttribute('href'), new URLSearchParams({ collapsed }));
}

export default class extends Controller {
    connect() {
        const wrap = () => document.getElementById('wrap');
        const handlers = [
            ["a[data-toggle='side']", (link) => {
                const shown = !wrap().classList.contains('mini-screen-show-side');
                link.classList.toggle('active', shown);
                wrap().classList.toggle('mini-screen-show-side', shown);
            }],
            ["a[data-toggle='help']", (link) => {
                const shown = !wrap().classList.contains('show-help');
                document.querySelectorAll('a[data-toggle="help"]').forEach((help) => help.classList.toggle('active', shown));
                wrap().classList.toggle('show-help', shown);
                dispatch(window, 'resize');
                save(link, shown ? 0 : 1);
            }],
            ["a[data-toggle='kujaku']", (link) => {
                const kujaku = link.closest('.kujaku');
                const collapsed = !kujaku.classList.contains('collapsed');
                kujaku.classList.toggle('collapsed', collapsed);
                save(link, collapsed ? 1 : 0);
            }],
            ['a[data-toggle-snippet]', (link) => {
                const snippet = link.closest('.snippet');
                const collapsed = !snippet.classList.contains('collapsed');
                snippet.classList.toggle('collapsed', collapsed);
                (collapsed ? slideUp : slideDown)(snippet.querySelectorAll('.snippet-content'));
                save(link, collapsed ? 1 : 0);
            }],
        ];
        const unbinds = handlers.map(([selector, handler]) => on(document, 'click', selector, (event, link) => {
            event.preventDefault();
            event.stopPropagation();
            handler(link);
        }));
        this.unbind = () => unbinds.forEach((unbind) => unbind());
    }

    disconnect() {
        this.unbind();
    }
}
