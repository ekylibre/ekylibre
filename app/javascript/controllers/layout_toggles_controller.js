import { Controller } from '@hotwired/stimulus';
import { onDocumentEvents } from 'lib/document_events';

// Global controller (on the layout body): side menu (small screens), help
// panel, kujaku filters and snippets are shown or collapsed; the state of the
// last three is saved with a request to the link (former ui.js)
function save(link, data) {
    window.jQuery.ajax(link.attr('href'), { data, type: 'POST' });
}

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ["click", "a[data-toggle='side']", (event) => {
                const shown = !$('#wrap').hasClass('mini-screen-show-side');
                $(event.currentTarget).toggleClass('active', shown);
                $('#wrap').toggleClass('mini-screen-show-side', shown);
                return false;
            }],
            ["click", "a[data-toggle='help']", (event) => {
                const shown = !$('#wrap').hasClass('show-help');
                $('a[data-toggle="help"]').toggleClass('active', shown);
                $('#wrap').toggleClass('show-help', shown);
                $(window).trigger('resize');
                save($(event.currentTarget), { collapsed: shown ? 0 : 1 });
                return false;
            }],
            ["click", "a[data-toggle='kujaku']", (event) => {
                const link = $(event.currentTarget);
                const wrap = link.closest('.kujaku');
                const collapsed = !wrap.hasClass('collapsed');
                wrap.toggleClass('collapsed', collapsed);
                save(link, { collapsed: collapsed ? 1 : 0 });
                return false;
            }],
            ['click', 'a[data-toggle-snippet]', (event) => {
                const link = $(event.currentTarget);
                const snippet = link.closest('.snippet');
                const collapsed = !snippet.hasClass('collapsed');
                snippet.toggleClass('collapsed', collapsed);
                snippet.find('.snippet-content')[collapsed ? 'slideUp' : 'slideDown']();
                save(link, { collapsed: collapsed ? 1 : 0 });
                return false;
            }],
        ]);
    }

    disconnect() {
        this.unbind();
    }
}
