import { Controller } from '@hotwired/stimulus';
import { dispatch, on } from 'lib/dom';
import http from 'lib/http';

// Journal entry form (former backend/journal_entries.js): currency of the
// financial year of the printing date (data-change-url), entry
// autocompletion preference, conversion of the real debit/credit amounts with
// the exchange rate and repartition of the rounding error on the converted
// amounts when the real amounts are balanced
const nextMatching = (element, selector) => {
    const next = element ? element.nextElementSibling : null;
    return next && next.matches(selector) ? next : null;
};

export default class extends Controller {
    connect() {
        this.unbinds = [
            on(this.element, 'change keyup', '#journal_entry_printed_on', (_event, input) => this.checkFinancialYearCurrency(input)),
            on(this.element, 'change', '#preference_entry_autocompletion', () => this.toggleAutocompletion()),
        ];
        if (!this.element.querySelector('#subtotal')) return;
        ['debit', 'credit'].forEach((column) => {
            this.unbinds.push(on(this.element, 'change keyup paste', `.real-${column}`, (_event, input) => {
                this.convert(input, column);
                this.evening();
            }));
        });
        this.unbinds.push(on(this.element, 'change keyup paste', '#journal_entry_real_currency_rate', () => {
            this.convertAll();
            this.evening();
        }));
        this.observer = new MutationObserver((mutations) => mutations.forEach((mutation) => {
            if (mutation.addedNodes.length > 0) {
                this.convertAll();
                this.evening();
            }
        }));
        this.observer.observe(this.element.querySelector('#items-table'), { childList: true });
        // to avoid autocalculate messing up our first error calculation
        this.timeout = window.setTimeout(() => this.evening(), 500);
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
        if (this.observer) this.observer.disconnect();
        window.clearTimeout(this.timeout);
    }

    checkFinancialYearCurrency(input) {
        const changeItem = this.element;
        const date = input.value;
        if (!/^\d\d\d\d-\d\d-\d\d$/.test(date)) return;
        http.get(changeItem.dataset.changeUrl, { params: { on: date } }).then(({ data }) => {
            changeItem.setAttribute('data-with-change', data.from !== data.to ? 'true' : 'false');
            changeItem.querySelectorAll('#journal_entry_real_currency_rate').forEach((rate) => { rate.value = data.exchange_rate; });
            changeItem.querySelectorAll('label[data-change-label]').forEach((label) => {
                label.innerHTML = label.dataset.changeLabel.replace(/\{\{FROM\}\}/, data.from).replace(/\{\{TO\}\}/, data.to);
            });
            changeItem.querySelectorAll('.financial-year-currency').forEach((currency) => { currency.innerHTML = data.to; });
        });
        // checks the date against the financial year (financial-year-dates controller)
        document.querySelectorAll('#financial-year-dates').forEach((element) => dispatch(element, 'financial-year-dates:check'));
    }

    toggleAutocompletion() {
        const checkbox = document.getElementById('preference_entry_autocompletion');
        http.request({ method: 'patch', url: '/backend/journal_entries/toggle-autocompletion', data: new URLSearchParams({ autocompletion: checkbox.checked }) })
            .catch(() => { checkbox.checked = !checkbox.checked; });
    }

    sum(column) {
        return [...document.querySelectorAll(`td.${column}-without-error-correction`)].reduce((sum, cell) => {
            const value = parseFloat(cell.innerHTML);
            return Number.isNaN(value) ? sum : sum + value;
        }, 0);
    }

    withoutError(cell) {
        const column = cell.className.split(' ').filter((name) => name === 'credit' || name === 'debit')[0];
        const next = nextMatching(cell, `td.${column}-without-error-correction`);
        return next ? next.innerHTML : undefined;
    }

    resetCorrectedValues() {
        // Cells without a following uncorrected value are kept (jQuery html(undefined))
        ['debit', 'credit'].forEach((column) => document.querySelectorAll(`td.${column}`).forEach((cell) => {
            const value = this.withoutError(cell);
            if (value !== undefined) cell.innerHTML = value;
        }));
    }

    errorRepartition(column, sum, errorSum) {
        const precision = parseFloat((document.querySelector(`#entry-${column}.decimal`) || { dataset: {} }).dataset.calculateRound);
        const factor = 10 ** precision;
        const error = Math.abs(Math.round(errorSum * factor));
        let left = error;
        document.querySelectorAll(`.${column}`).forEach((cell) => {
            const value = parseFloat(this.withoutError(cell)) * factor;
            if (!Number.isNaN(value)) {
                const toCorrect = Math.ceil(Math.min(left, (value / (sum * factor)) * error));
                cell.innerHTML = Math.round(value + toCorrect) / factor;
                left -= toCorrect;
            }
        });
    }

    evening() {
        this.resetCorrectedValues();
        const total = document.getElementById('total');
        if (!total || !total.classList.contains('valid')) return;
        const debit = this.sum('debit');
        const credit = this.sum('credit');
        const errorSum = debit - credit;
        if (errorSum > 0) {
            this.errorRepartition('credit', credit, errorSum);
        } else if (errorSum < 0) {
            this.errorRepartition('debit', debit, errorSum);
        }
    }

    convert(input, column) {
        const nextRow = nextMatching(input.closest('tr'), 'tr');
        const field = nextRow ? nextRow.querySelector(`td.${column}`) : null;
        if (!field) return;
        const precision = parseFloat(field.dataset.calculateRound);
        const rate = parseFloat((document.getElementById('journal_entry_real_currency_rate') || {}).value);
        let value = rate * parseFloat(input.value);
        value = Math.round(value * 10 ** precision) / 10 ** precision;
        field.innerHTML = value;
        const without = nextMatching(field, `td.${column}-without-error-correction`);
        if (without) without.innerHTML = value;
    }

    convertAll() {
        ['debit', 'credit'].forEach((column) => document.querySelectorAll(`.real-${column}`).forEach((input) => this.convert(input, column)));
    }
}
