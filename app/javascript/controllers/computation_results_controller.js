import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Computation results row of a list (#computation-results): kept at the
// bottom of the window under long lists, its cells aligned with the columns;
// realigned when rows are checked (former backend/list_total.js)
export default class extends Controller {
    connect() {
        this.place();
        let timer = 0;
        this.unbind = onJQueryEvents(document, 'click', () => {
            if ((new Date() - timer) > 1000) {
                timer = new Date();
                this.align();
            }
        }, '.list-selector');
    }

    disconnect() {
        this.unbind();
    }

    place() {
        const $ = window.jQuery;
        const row = $(this.element);
        if ($('table').height() > ($(window).height() - ($('header').height() * 2) - $('nav').height())) {
            if ($(window).width() > 1327) {
                row.css({ position: 'absolute', bottom: '0px', 'max-width': row.closest('table').width() + 'px' });
            }
            row.children('td').each(function (index) {
                const header = $(this).closest('table').find($('thead > tr > th'))[index];
                $(this).css('max-width', 'none');
                $(this).width($(header).width());
            });
        }
    }

    align() {
        const $ = window.jQuery;
        $(this.element).find('td > div').each(function () {
            const parent = $(this).parent();
            const width = parent.width();
            const cellClass = parent.attr('class');
            if ($('.' + cellClass).width() !== width) $('.' + cellClass).width(width);
        });
    }
}
