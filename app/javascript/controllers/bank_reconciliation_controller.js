import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';
import { eventDetail } from 'lib/ujs';
import { BankReconciliation, currentReconciliation, setCurrentReconciliation } from 'lib/bank_reconciliation';
import moment from 'moment';

// Bank reconciliation list: lines are selected, lettered, completed or
// removed, the list scrolls to the item given by scroll_to (former
// backend/bank_statements.js). The reconciliation is the current one of the
// page for the new line date pickers (currentReconciliation).
export default class extends Controller {
    connect() {
        const reconciliation = new BankReconciliation(parseInt(this.element.dataset.currencyPrecision, 10));
        this.reconciliation = reconciliation;
        setCurrentReconciliation(reconciliation);
        const bind = (events, selector, handler) => on(this.element, events, selector, handler);
        const lineAction = (method) => (event, link) => {
            event.preventDefault();
            event.stopPropagation();
            reconciliation[method](reconciliation.closestLine(link));
        };
        this.unbinds = [
            bind('click', '.reconciliation-item[data-type=bank_statement_item] a#delete', lineAction('destroyLine')),
            // A click selects or deselects the line (state read once)
            bind('click', '.reconciliation-item', (event, line) => {
                if (line.classList.contains('selected')) {
                    if (!event.target.matches('input,a')) reconciliation.deselectLine(line);
                } else if (!event.target.matches('input,a,form')) {
                    reconciliation.selectLine(line);
                }
            }),
            bind('click', '.reconciliation-item a#clear', lineAction('clearReconciliationLetterFromLine')),
            bind('click', '.reconciliation-item[data-type=journal_entry_item] a#complete', lineAction('completeJournalEntryItems')),
            bind('confirm:complete', '#reset_reconciliation', (event) => {
                if (eventDetail(event)[0]) reconciliation.clearAllReconciliationLetters();
            }),
            bind('click', '#auto_reconciliation', () => reconciliation.autoReconciliate()),
            bind('change', '#hide-lettered', () => reconciliation.uiUpdate()),
            bind('change', '#set_period', (event) => this.setPeriod(event.target.value)),
        ];
        reconciliation.initialize();
        const position = /.*scroll_to=(\d+).*/.exec(window.location.search);
        if (position) {
            const item = document.querySelector(`[data-type=bank_statement_item][data-id='${position[1]}']`);
            const section = item ? item.closest('.date-section') : null;
            const list = document.querySelector('.list');
            if (section && list) list.scrollTop = section.offsetTop - list.offsetTop;
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
        if (currentReconciliation() === this.reconciliation) setCurrentReconciliation(null);
    }

    setPeriod(value) {
        const matches = value.match(/\d+-\d+-\d+/g);
        if (!matches || matches.length !== 2) return;
        const url = new URL(window.location.href);
        url.searchParams.set('period_start', moment(matches[0]).format('YYYY-MM-DD'));
        url.searchParams.set('period_end', moment(matches[1]).format('YYYY-MM-DD'));
        if (window.location.href !== url.toString()) window.location.href = url.toString();
    }
}
