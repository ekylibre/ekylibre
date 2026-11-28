import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { BankReconciliation } from 'lib/bank_reconciliation';

// Bank reconciliation list: lines are selected, lettered, completed or
// removed, the list scrolls to the item given by scroll_to (former
// backend/bank_statements.js). The reconciliation stays available as
// ekylibre.bankReconciliation for the new line date pickers.
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const reconciliation = new BankReconciliation(parseInt(this.element.dataset.currencyPrecision, 10));
        this.reconciliation = reconciliation;
        window.ekylibre.bankReconciliation = reconciliation;
        const on = (events, selector, handler) => onJQueryEvents(this.element, events, handler, selector);
        const lineAction = (method) => (event) => {
            reconciliation[method](reconciliation.closestLine($(event.currentTarget)));
            return false;
        };
        this.unbinds = [
            on('click', '.reconciliation-item[data-type=bank_statement_item] a#delete', lineAction('destroyLine')),
            on('click', '.reconciliation-item:not(.selected)', (event) => {
                if (!$(event.target).is('input,a,form')) reconciliation.selectLine($(event.currentTarget));
            }),
            on('click', '.reconciliation-item.selected', (event) => {
                if (!$(event.target).is('input,a')) reconciliation.deselectLine($(event.currentTarget));
            }),
            on('click', '.reconciliation-item a#clear', (event) => {
                event.stopPropagation();
                return lineAction('clearReconciliationLetterFromLine')(event);
            }),
            on('click', '.reconciliation-item[data-type=journal_entry_item] a#complete', lineAction('completeJournalEntryItems')),
            on('confirm:complete', '#reset_reconciliation', (_event, response) => {
                if (response) reconciliation.clearAllReconciliationLetters();
            }),
            on('click', '#auto_reconciliation', () => reconciliation.autoReconciliate()),
            on('change', '#hide-lettered', () => reconciliation.uiUpdate()),
            on('change', '#set_period', (event) => this.setPeriod(event.target.value)),
        ];
        reconciliation.initialize();
        const position = /.*scroll_to=(\d+).*/.exec(window.location.search);
        if (position) {
            const section = $(`[data-type=bank_statement_item][data-id=${position[1]}]`).parents('.date-section')[0];
            $('.list').scrollTop(section.offsetTop - $('.list')[0].offsetTop);
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
        if (window.ekylibre.bankReconciliation === this.reconciliation) window.ekylibre.bankReconciliation = null;
    }

    setPeriod(value) {
        const matches = value.match(/\d+-\d+-\d+/g);
        if (!matches || matches.length !== 2) return;
        const url = new URL(window.location.href);
        url.searchParams.set('period_start', window.moment(matches[0]).format('YYYY-MM-DD'));
        url.searchParams.set('period_end', window.moment(matches[1]).format('YYYY-MM-DD'));
        if (window.location.href !== url.toString()) window.location.href = url.toString();
    }
}
