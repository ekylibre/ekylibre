import { Controller } from '@hotwired/stimulus';
import flatpickr from 'flatpickr';
import moment from 'moment';
import { I18n } from 'services/i18n';
import { currentReconciliation } from 'lib/bank_reconciliation';

// "New line" button of the bank reconciliation: opens a date picker limited
// to the bank statements periods (data-bank-statement-dates-ranges), the
// chosen date creates a bank statement item (former backend/bank_statement.js)
export default class extends Controller {
    connect() {
        if (!document.getElementById('reconciliation-list')) return;
        const ranges = JSON.parse(this.element.dataset.bankStatementDatesRanges);
        this.picker = flatpickr(this.element, {
            enable: ranges.map((range) => ({ from: range.start, to: range.end })),
            locale: I18n.locale.slice(0, 2),
            defaultDate: moment.min(ranges.map((range) => moment(range.start))).toDate(),
            onChange: (selectedDates) => currentReconciliation()?.createBankStatementItem(selectedDates[0]),
            clickOpens: false,
        });
    }

    disconnect() {
        if (this.picker) this.picker.destroy();
    }

    open() {
        if (this.picker) this.picker.open();
    }
}
