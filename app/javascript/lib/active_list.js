// Lists rendered by ActiveList (lib/active_list): the element with
// data-list-source holds the table, its controls (actions, pagination,
// settings) are elsewhere with data-list-ref (former active_list.jquery.js).
// The checked rows are kept in the selection property of the list, with the
// values of their computed columns.
import { dispatch, hide, isVisible, show } from 'lib/dom';
import http from 'lib/http';

function columnFor(list, cell) {
    const column = typeof cell === 'string' ? cell : cell.dataset.listColumnHeader;
    return list.querySelector(`th[data-list-column-cells='${column}']`);
}

const computationFor = (list, cell) => {
    const column = columnFor(list, cell);
    return column ? column.dataset.listColumnComputation : undefined;
};

function selectionOf(list) {
    return list.selection != null ? list.selection : {};
}

function rowValues(list, row, existing = {}) {
    const values = existing;
    row.querySelectorAll('td').forEach((cell) => {
        if (computationFor(list, cell) == null) return;
        const column = columnFor(list, cell).dataset.listColumnCells;
        if (values[column] == null) values[column] = [];
        values[column].push(parseFloat(cell.dataset.listCellValue));
    });
    return values;
}

// The list of the control (data-list-ref)
export function listOf(control) {
    const reference = control.closest('*[data-list-ref]');
    return reference ? document.getElementById(reference.dataset.listRef) : null;
}

// Reloads the content of the list with the given parameters (sort, dir,
// page, per_page)
export function refresh(list, options) {
    const table = list.querySelector('table[data-current-page]');
    const tableData = table ? table.dataset : {};
    const parameters = {
        sort: tableData.listSortBy,
        dir: tableData.listSortDir,
        page: tableData.listCurrentPage,
        per_page: tableData.listPageSize,
        only: 'content',
        redirect: list.dataset.listRedirect,
        ...options,
    };
    http.get(list.dataset.listSource, { params: parameters, headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
        const content = document.createElement('div');
        content.innerHTML = data;
        const control = content.querySelector('.list-control');
        ['actions', 'pagination', 'footer-pagination', 'settings'].forEach((type) => {
            const replacement = control ? control.querySelector(`.list-${type}`) : null;
            document.querySelectorAll(`*[data-list-ref='${list.id}'].list-${type}`).forEach((element) => {
                if (replacement) element.replaceWith(replacement.cloneNode(true)); else element.remove();
            });
        });
        const listData = content.querySelector('.list-data');
        list.querySelectorAll('.list-data').forEach((element) => element.replaceChildren(...(listData ? [listData.cloneNode(true)] : [])));
        const selection = list.selection;
        if (selection != null) {
            Object.keys(selection).forEach((id) => {
                list.querySelectorAll(`input[data-list-selector='${id}']`).forEach((input) => {
                    input.setAttribute('checked', 'checked');
                    input.checked = true;
                    const row = input.closest('tr');
                    if (row) row.classList.add('selected');
                });
            });
            updateResults(list);
            checkGlobalButtons(list);
        }
        dispatch(list, 'page:change');
        dispatch(document, 'list:page:change');
    });
    return false;
}

export function moveToPage(list, page) {
    if (Number.isNaN(Number(page))) console.error(`Cannot move to page ${page}. A number is expected`);
    return refresh(list, { page });
}

// Adds or removes the row of the checkbox in the selection
export function select(checkbox, update = true) {
    const list = checkbox.closest('*[data-list-source]');
    const row = checkbox.closest('tr');
    const selection = selectionOf(list);
    const key = checkbox.dataset.listSelector;
    const present = Object.keys(selection).includes(String(key));
    if (checkbox.checked) {
        if (!present) selection[key] = rowValues(list, row, selection[key]);
        row.classList.add('selected');
    } else {
        if (present) delete selection[key];
        row.classList.remove('selected');
    }
    list.selection = selection;
    if (update) {
        updateResults(list);
        checkGlobalButtons(list);
    }
}

// Sums and averages of the computed columns for the selected rows
export function updateResults(list) {
    const results = {};
    Object.values(selectionOf(list)).forEach((columns) => {
        Object.entries(columns).forEach(([column, values]) => {
            const computation = computationFor(list, column);
            if (computation !== 'sum' && computation !== 'average') {
                console.log(`Don't know how to handle computation ${computation}. Skipping.`);
                return;
            }
            results[column] = (results[column] || []).concat(values);
        });
    });
    const resultCells = (column) => list.querySelectorAll(`#computation-results td[data-list-result-for="${column}"] #list-computation-result`);
    Object.entries(results).forEach(([column, values]) => {
        let total = values.reduce((sum, value) => sum + value);
        if (computationFor(list, column) === 'average') total /= values.length;
        list.setAttribute(`data-list-result-${column}`, total);
        const header = columnFor(list, column);
        const precision = parseInt(header.dataset.listColumnUnitPrecision, 10);
        const symbol = header.dataset.listColumnUnitSymbol;
        let displayable = '';
        if (precision && symbol) {
            const magnitude = 10 ** precision;
            displayable = `${(Math.round(total * magnitude) / magnitude).toFixed(precision)} ${symbol}`;
        }
        resultCells(column).forEach((cell) => { cell.innerHTML = displayable; });
    });
    list.querySelectorAll('th[data-list-column-computation]').forEach((header) => {
        const column = header.dataset.listColumnCells;
        if (results[column] !== undefined && results[column].length !== 0) return;
        list.removeAttribute(`data-list-result-${column}`);
        resultCells(column).forEach((cell) => { cell.innerHTML = ''; });
    });
}

// Shows the actions on many rows (with their IDs) while rows are selected
export function checkGlobalButtons(list) {
    const selection = list.selection || {};
    const actions = [...document.querySelectorAll(`*[data-list-ref='${list.id}']`)];
    const find = (selector) => actions.flatMap((action) => [...action.querySelectorAll(selector)]);
    const { length } = Object.keys(selection);
    list.querySelectorAll('tr.selected-count th').forEach((caption) => {
        caption.textContent = caption.textContent.replace(/(##NUM##|\d+)/, length);
        toggleElement(caption.parentElement, length > 0);
    });
    const none = find("*[data-list-actioner='none']");
    const many = find("*[data-list-actioner='many']");
    if (length > 0) {
        hide(none.filter(isVisible));
        show(many.filter((element) => !isVisible(element)));
    } else {
        show(none.filter((element) => !isVisible(element)));
        hide(many.filter(isVisible));
    }
    many.forEach((button) => {
        if (button.hrefPattern == null) button.hrefPattern = button.getAttribute('href');
        button.setAttribute('href', button.hrefPattern.replace(encodeURIComponent('##IDS##'), Object.keys(selection).join(',')));
    });
}

function toggleElement(element, shown) {
    if (shown) show(element); else hide(element);
}
