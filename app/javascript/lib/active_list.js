// Lists rendered by ActiveList (lib/active_list): the element with
// data-list-source holds the table, its controls (actions, pagination,
// settings) are elsewhere with data-list-ref (former active_list.jquery.js).
// The checked rows are kept in the selection property of the list, with the
// values of their computed columns.
const $ = (...args) => window.jQuery(...args);

function columnFor(list, cell) {
    const column = typeof cell === 'string' ? cell : $(cell).data('list-column-header');
    return list.find(`th[data-list-column-cells='${column}']`);
}

const computationFor = (list, cell) => columnFor(list, cell).data('list-column-computation');

function selectionOf(list) {
    return list.prop('selection') != null ? list.prop('selection') : {};
}

function rowValues(list, row, existing = {}) {
    const values = existing;
    row.find('td').each((_index, cell) => {
        if (computationFor(list, cell) == null) return;
        const column = columnFor(list, cell).data('list-column-cells');
        if (values[column] == null) values[column] = [];
        values[column].push(parseFloat($(cell).data('list-cell-value')));
    });
    return values;
}

// The list of the control (data-list-ref)
export function listOf(control) {
    return $(`#${$(control).closest('*[data-list-ref]').data('list-ref')}`);
}

// Reloads the content of the list with the given parameters (sort, dir,
// page, per_page)
export function refresh(list, options) {
    const table = list.find('table[data-current-page]').first();
    const parameters = {
        sort: table.data('list-sort-by'),
        dir: table.data('list-sort-dir'),
        page: table.data('list-current-page'),
        per_page: table.data('list-page-size'),
        only: 'content',
        redirect: list.data('list-redirect'),
        ...options,
    };
    const listId = list.attr('id');
    window.jQuery.ajax(list.data('list-source'), {
        data: parameters,
        dataType: 'html',
        success(data) {
            const content = $(data);
            const control = content.find('.list-control');
            ['actions', 'pagination', 'footer-pagination', 'settings'].forEach((type) => {
                $(`*[data-list-ref='${listId}'].list-${type}`).replaceWith(control.find(`.list-${type}`));
            });
            list.find('.list-data').html(content.find('.list-data'));
            const selection = list.prop('selection');
            if (selection != null) {
                Object.keys(selection).forEach((id) => {
                    list.find(`input[data-list-selector='${id}']`).attr('checked', 'checked').closest('tr').addClass('selected');
                });
                updateResults(list);
                checkGlobalButtons(list);
            }
            list.trigger('page:change');
            $(document).trigger('list:page:change');
            return true;
        },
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
    const key = checkbox.data('list-selector');
    const present = Object.keys(selection).includes(String(key));
    if (checkbox.is(':checked')) {
        if (!present) selection[key] = rowValues(list, row, selection[key]);
        row.addClass('selected');
    } else {
        if (present) delete selection[key];
        row.removeClass('selected');
    }
    list.prop('selection', selection);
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
    const resultCell = (column) => list.find(`#computation-results td[data-list-result-for="${column}"] #list-computation-result`);
    Object.entries(results).forEach(([column, values]) => {
        let total = values.reduce((sum, value) => sum + value);
        if (computationFor(list, column) === 'average') total /= values.length;
        list.attr(`data-list-result-${column}`, total);
        const precision = parseInt(columnFor(list, column).data('list-column-unit-precision'), 10);
        const symbol = columnFor(list, column).data('list-column-unit-symbol');
        let displayable;
        if (precision && symbol) {
            const magnitude = 10 ** precision;
            displayable = `${(Math.round(total * magnitude) / magnitude).toFixed(precision)} ${symbol}`;
        }
        resultCell(column).html(displayable);
    });
    list.find('th[data-list-column-computation]').each((_index, header) => {
        const column = $(header).data('list-column-cells');
        if (results[column] !== undefined && results[column].length !== 0) return;
        list.removeAttr(`data-list-result-${column}`);
        resultCell(column).html('');
    });
}

// Shows the actions on many rows (with their IDs) while rows are selected
export function checkGlobalButtons(list) {
    const selection = list.prop('selection');
    const actions = $(`*[data-list-ref='${list.attr('id')}']`);
    const caption = list.find('tr.selected-count th');
    const { length } = Object.keys(selection);
    caption.text(caption.text().replace(/(##NUM##|\d+)/, length));
    if (length > 0) {
        caption.parent().show();
        actions.find("*[data-list-actioner='none']:visible").hide();
        actions.find("*[data-list-actioner='many']:hidden").show();
    } else {
        caption.parent().hide();
        actions.find("*[data-list-actioner='none']:hidden").show();
        actions.find("*[data-list-actioner='many']:visible").hide();
    }
    actions.find("*[data-list-actioner='many']").each((_index, element) => {
        const button = $(element);
        if (button.prop('hrefPattern') == null) button.prop('hrefPattern', button.attr('href'));
        button.attr('href', button.prop('hrefPattern').replace(encodeURIComponent('##IDS##'), Object.keys(selection).join(',')));
    });
}
