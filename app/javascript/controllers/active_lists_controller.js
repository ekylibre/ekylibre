import { Controller } from '@hotwired/stimulus';
import { checkGlobalButtons, listOf, moveToPage, refresh, select, updateResults } from 'lib/active_list';
import { onDocumentEvents } from 'lib/document_events';

// Global controller (on the layout body): lists are sorted, paginated, their
// columns toggled and their rows selected (lib/active_list), as their content
// and controls are replaced on each page (former active_list.jquery.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['click', '*[data-list-source] th[data-list-column][data-list-column-sort]', (event) => {
                const sorter = $(event.currentTarget);
                return refresh(sorter.closest('*[data-list-source]'), { sort: sorter.data('list-column'), dir: sorter.data('list-column-sort') });
            }],
            ['click', '*[data-list-source] td>input[data-list-selector]', (event) => {
                const mainCheckbox = $('input[data-list-selector]').first();
                const someChecked = $('*[data-list-source] td>input[data-list-selector]:checked').length > 0;
                const someUnchecked = $('*[data-list-source] td>input[data-list-selector]:not(:checked)').length > 0;
                mainCheckbox.prop('indeterminate', someChecked && someUnchecked);
                mainCheckbox.prop('checked', someChecked || !someUnchecked);
                select($(event.currentTarget));
                return true;
            }],
            ['click', '*[data-list-ref] *[data-list-change-page-size]', (event) => {
                const perPage = $(event.currentTarget).data('list-change-page-size');
                if (Number.isNaN(Number(perPage))) {
                    console.error(`@list-change-page-size attribute is not a number: ${perPage}`);
                } else {
                    const list = listOf(event.currentTarget);
                    list.prop('selection', {});
                    updateResults(list);
                    checkGlobalButtons(list);
                    refresh(list, { per_page: perPage });
                }
                return false;
            }],
            ['click', '*[data-list-ref] *[data-list-toggle-column]', (event) => this.toggleColumn($(event.currentTarget))],
            ['change', 'input[data-list-selector=all]', (event) => {
                const checkbox = $(event.currentTarget);
                const check = checkbox.is(':checked');
                checkbox.closest('table').find('td > input[data-list-selector]').each((_index, input) => {
                    $(input).prop('checked', check).parents('tr').toggleClass('selected', check);
                    select($(input), false);
                });
                const list = checkbox.closest('*[data-list-source]');
                updateResults(list);
                checkGlobalButtons(list);
            }],
            ['click', '*[data-list-ref] a[data-list-move-to-page]', (event) => moveToPage(listOf(event.currentTarget), $(event.currentTarget).data('list-move-to-page'))],
            ['change', '*[data-list-ref] input[data-list-move-to-page]', (event) => moveToPage(listOf(event.currentTarget), $(event.currentTarget).data('list-move-to-page'))],
        ]);
    }

    disconnect() {
        this.unbind();
    }

    // Shows or hides the cells of the column, and saves it
    toggleColumn(toggler) {
        const columnId = toggler.data('list-toggle-column');
        const list = listOf(toggler);
        const column = list.find(`th[data-list-column="${columnId}"]`);
        const cells = list.find(`.${column.data('list-column-cells') || columnId}`);
        const shown = column.hasClass('hidden');
        cells.toggleClass('hidden', !shown);
        column.toggleClass('hidden', !shown);
        toggler.toggleClass('checked', shown).toggleClass('unchecked', !shown);
        window.jQuery.ajax(list.data('list-source'), { dataType: 'html', data: { visibility: shown ? 'shown' : 'hidden', column: columnId } });
        return false;
    }
}
