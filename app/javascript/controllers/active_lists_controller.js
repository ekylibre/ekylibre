import { Controller } from '@hotwired/stimulus';
import { checkGlobalButtons, listOf, moveToPage, refresh, select, updateResults } from 'lib/active_list';
import { on } from 'lib/dom';
import http from 'lib/http';

// Global controller (on the layout body): lists are sorted, paginated, their
// columns toggled and their rows selected (lib/active_list), as their content
// and controls are replaced on each page (former active_list.jquery.js)
export default class extends Controller {
    connect() {
        const bindings = [
            ['click', '*[data-list-source] th[data-list-column][data-list-column-sort]', (event, sorter) => {
                event.preventDefault();
                refresh(sorter.closest('*[data-list-source]'), { sort: sorter.dataset.listColumn, dir: sorter.dataset.listColumnSort });
            }],
            ['click', '*[data-list-source] td>input[data-list-selector]', (_event, checkbox) => {
                const mainCheckbox = document.querySelector('input[data-list-selector]');
                const someChecked = !!document.querySelector('*[data-list-source] td>input[data-list-selector]:checked');
                const someUnchecked = !!document.querySelector('*[data-list-source] td>input[data-list-selector]:not(:checked)');
                if (mainCheckbox) {
                    mainCheckbox.indeterminate = someChecked && someUnchecked;
                    mainCheckbox.checked = someChecked || !someUnchecked;
                }
                select(checkbox);
            }],
            ['click', '*[data-list-ref] *[data-list-change-page-size]', (event, control) => {
                event.preventDefault();
                event.stopPropagation();
                const perPage = control.dataset.listChangePageSize;
                if (Number.isNaN(Number(perPage))) {
                    console.error(`@list-change-page-size attribute is not a number: ${perPage}`);
                    return;
                }
                const list = listOf(control);
                list.selection = {};
                updateResults(list);
                checkGlobalButtons(list);
                refresh(list, { per_page: perPage });
            }],
            ['click', '*[data-list-ref] *[data-list-toggle-column]', (event, toggler) => {
                event.preventDefault();
                event.stopPropagation();
                this.toggleColumn(toggler);
            }],
            ['change', 'input[data-list-selector=all]', (_event, checkbox) => {
                const check = checkbox.checked;
                checkbox.closest('table').querySelectorAll('td > input[data-list-selector]').forEach((input) => {
                    input.checked = check;
                    const row = input.closest('tr');
                    if (row) row.classList.toggle('selected', check);
                    select(input, false);
                });
                const list = checkbox.closest('*[data-list-source]');
                updateResults(list);
                checkGlobalButtons(list);
            }],
            ['click', '*[data-list-ref] a[data-list-move-to-page]', (event, link) => {
                event.preventDefault();
                moveToPage(listOf(link), link.dataset.listMoveToPage);
            }],
            ['change', '*[data-list-ref] input[data-list-move-to-page]', (_event, input) => moveToPage(listOf(input), input.dataset.listMoveToPage)],
        ];
        const unbinds = bindings.map(([events, selector, handler]) => on(document, events, selector, handler));
        this.unbind = () => unbinds.forEach((unbind) => unbind());
    }

    disconnect() {
        this.unbind();
    }

    // Shows or hides the cells of the column, and saves it
    toggleColumn(toggler) {
        const columnId = toggler.dataset.listToggleColumn;
        const list = listOf(toggler);
        const column = list.querySelector(`th[data-list-column="${columnId}"]`);
        const cells = list.querySelectorAll(`.${(column && column.dataset.listColumnCells) || columnId}`);
        const shown = column.classList.contains('hidden');
        cells.forEach((cell) => cell.classList.toggle('hidden', !shown));
        column.classList.toggle('hidden', !shown);
        toggler.classList.toggle('checked', shown);
        toggler.classList.toggle('unchecked', !shown);
        http.get(list.dataset.listSource, { params: { visibility: shown ? 'shown' : 'hidden', column: columnId }, headers: { Accept: 'text/html, */*; q=0.01' } });
    }
}
