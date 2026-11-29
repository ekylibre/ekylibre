import { Controller } from '@hotwired/stimulus';
import { height, on, width } from 'lib/dom';

// Computation results row of a list (#computation-results): kept at the
// bottom of the window under long lists, its cells aligned with the columns;
// realigned when rows are checked (former backend/list_total.js)
export default class extends Controller {
    connect() {
        this.place();
        let timer = 0;
        this.unbind = on(document, 'click', '.list-selector', () => {
            if ((new Date() - timer) > 1000) {
                timer = new Date();
                this.align();
            }
        });
    }

    disconnect() {
        this.unbind();
    }

    place() {
        const row = this.element;
        const table = document.querySelector('table');
        const header = document.querySelector('header');
        const nav = document.querySelector('nav');
        if (height(table) <= height(window) - (height(header) * 2) - height(nav)) return;
        if (width(window) > 1327) {
            Object.assign(row.style, { position: 'absolute', bottom: '0px', maxWidth: `${width(row.closest('table'))}px` });
        }
        [...row.children].filter((child) => child.matches('td')).forEach((cell, index) => {
            const column = cell.closest('table').querySelectorAll('thead > tr > th')[index];
            cell.style.maxWidth = 'none';
            cell.style.width = `${width(column)}px`;
        });
    }

    align() {
        this.element.querySelectorAll('td > div').forEach((div) => {
            const parent = div.parentElement;
            const cellWidth = width(parent);
            const cellClass = parent.getAttribute('class');
            if (!cellClass) return;
            const cells = document.getElementsByClassName(cellClass);
            if (cells.length && width(cells[0]) !== cellWidth) [...cells].forEach((cell) => { cell.style.width = `${cellWidth}px`; });
        });
    }
}
