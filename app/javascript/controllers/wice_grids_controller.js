import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';
import { onPageLoad } from 'lib/page_load';
import http from 'lib/http';

// Global controller (on the layout body): the toolbar of the WiceGrid grids
// (in their cobble) lists their columns, which are shown or hidden and saved
// as user preferences (former wice_grid/settings.js)
function toolbar(container) {
    const cobble = container.closest('.cobble');
    return cobble ? cobble.querySelector('.wice-grid-toolbar') : null;
}

function addColumnsToToolbar(container) {
    const bar = toolbar(container);
    const menu = bar ? bar.querySelector('.dropdown-columns-menu') : null;
    if (!menu) return;
    container.querySelectorAll('.wice-grid.table .wice-grid-title-row th').forEach((column) => {
        const line = document.createElement('li');
        line.className = `wice-grid-columns-selector ${column.classList.contains('hidden') ? 'unchecked' : 'checked'}`;
        line.setAttribute('data-corresponding-column', column.id);
        const link = document.createElement('a');
        const label = document.createElement('span');
        label.textContent = column.textContent;
        link.append(document.createElement('i'), label);
        line.append(link);
        menu.append(line);
    });
}

export default class extends Controller {
    connect() {
        const unbindOver = on(document, 'mouseover', '.wice-grid-toolbar .parent', (_event, parent) => {
            const bar = toolbar(parent);
            if (bar && bar.classList.contains('menu-up')) {
                const menu = bar.querySelector('.dropdown-columns-menu');
                if (menu) menu.setAttribute('style', `top: -${menu.offsetHeight}px;`);
            }
        });
        const unbindClick = on(document, 'click', '.wice-grid-toolbar .wice-grid-columns-selector', (_event, selector) => {
            const column = selector.dataset.correspondingColumn;
            const shown = !selector.classList.contains('checked');
            selector.classList.toggle('checked', shown);
            selector.classList.toggle('unchecked', !shown);
            document.querySelectorAll(`thead #${column}, tbody #${column}`).forEach((cell) => cell.classList.toggle('hidden', !shown));
            http.post('/backend/users/wice_grid_preferences/save_column', { preference: { name: `wice_grid_column.${column}`, value: shown, nature: 'boolean' } });
        });
        this.unbind = () => { unbindOver(); unbindClick(); };
        this.cancelSetUp = onPageLoad(() => document.querySelectorAll('.wice-grid-container').forEach((container) => addColumnsToToolbar(container)));
    }

    disconnect() {
        this.unbind();
        this.cancelSetUp();
    }
}
