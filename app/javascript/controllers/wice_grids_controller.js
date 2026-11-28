import { Controller } from '@hotwired/stimulus';
import { onDocumentEvents } from 'lib/document_events';
import { onPageLoad } from 'lib/page_load';

// Global controller (on the layout body): the toolbar of the WiceGrid grids
// (in their cobble) lists their columns, which are shown or hidden and saved
// as user preferences (former wice_grid/settings.js)
function toolbar(container) {
    return window.jQuery(container).closest('.cobble').find('.wice-grid-toolbar');
}

function addColumnsToToolbar(container) {
    const $ = window.jQuery;
    $(container).find('.wice-grid.table .wice-grid-title-row th').each((_index, column) => {
        const line = $('<li>')
            .addClass(`wice-grid-columns-selector ${$(column).hasClass('hidden') ? 'unchecked' : 'checked'}`)
            .attr('data-corresponding-column', $(column).attr('id'))
            .append($('<a>').append('<i></i>', $('<span>').text($(column).text())));
        toolbar(container).find('.dropdown-columns-menu').append(line);
    });
}

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['mouseover', '.wice-grid-toolbar .parent', (event) => {
                const bar = toolbar(event.currentTarget);
                if (bar.hasClass('menu-up')) {
                    const menu = bar.find('.dropdown-columns-menu');
                    menu.attr('style', `top: -${menu.height()}px;`);
                }
            }],
            ['click', '.wice-grid-toolbar .wice-grid-columns-selector', (event) => {
                const selector = $(event.currentTarget);
                const column = selector.data('corresponding-column');
                const shown = !selector.hasClass('checked');
                selector.toggleClass('checked', shown).toggleClass('unchecked', !shown);
                $(`thead #${column}`).toggleClass('hidden', !shown);
                $(`tbody #${column}`).toggleClass('hidden', !shown);
                $.ajax({
                    url: '/backend/users/wice_grid_preferences/save_column',
                    method: 'POST',
                    dataType: 'json',
                    data: { preference: { name: `wice_grid_column.${column}`, value: shown, nature: 'boolean' } },
                });
            }],
        ]);
        this.cancelSetUp = onPageLoad(() => $('.wice-grid-container').each((_index, container) => addColumnsToToolbar(container)));
    }

    disconnect() {
        this.unbind();
        this.cancelSetUp();
    }
}
