import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Journal entry form (former backend/journal_entries.js): currency of the
// financial year of the printing date (data-change-url), entry
// autocompletion preference, conversion of the real debit/credit amounts with
// the exchange rate and repartition of the rounding error on the converted
// amounts when the real amounts are balanced
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbinds = [
            onJQueryEvents(this.element, 'change keyup', (event) => this.checkFinancialYearCurrency(event.currentTarget), '#journal_entry_printed_on'),
            onJQueryEvents(this.element, 'change', () => this.toggleAutocompletion(), '#preference_entry_autocompletion'),
        ];
        if (!$(this.element).find('#subtotal').length) return;
        ['debit', 'credit'].forEach((column) => {
            this.unbinds.push(onJQueryEvents(this.element, 'change keyup paste', (event) => {
                this.convert(event.currentTarget, column);
                this.evening();
            }, `.real-${column}`));
        });
        this.unbinds.push(onJQueryEvents(this.element, 'change keyup paste', () => {
            this.convertAll();
            this.evening();
        }, '#journal_entry_real_currency_rate'));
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
        const $ = window.jQuery;
        const changeItem = $(this.element);
        const date = $(input).val();
        if (!/^\d\d\d\d-\d\d-\d\d$/.test(date)) return;
        $.ajax({
            url: changeItem.data('change-url'),
            data: { on: date },
            dataType: 'json',
            success(data) {
                changeItem.attr('data-with-change', data.from !== data.to ? 'true' : 'false');
                changeItem.find('#journal_entry_real_currency_rate').val(data.exchange_rate);
                const label = changeItem.find('label[data-change-label]');
                label.html(label.data('change-label').replace(/\{\{FROM\}\}/, data.from).replace(/\{\{TO\}\}/, data.to));
                changeItem.find('.financial-year-currency').html(data.to);
            },
        });
        // checks the date against the financial year (financial-year-dates controller)
        $('#financial-year-dates').trigger('financial-year-dates:check');
    }

    toggleAutocompletion() {
        const $ = window.jQuery;
        const checkbox = $('#preference_entry_autocompletion');
        $.ajax({
            url: '/backend/journal_entries/toggle-autocompletion',
            type: 'patch',
            data: { autocompletion: checkbox.is(':checked') },
            error() { checkbox.attr('checked', !checkbox.is(':checked')); },
        });
    }

    sum(column) {
        const $ = window.jQuery;
        let sum = 0;
        $(`td.${column}-without-error-correction`).each((index, cell) => {
            const value = parseFloat($(cell).html());
            if (!isNaN(value)) sum += value;
        });
        return sum;
    }

    withoutError(cell) {
        const column = cell.className.split(' ').filter((name) => name === 'credit' || name === 'debit')[0];
        return window.jQuery(cell).next(`td.${column}-without-error-correction`).html();
    }

    resetCorrectedValues() {
        const $ = window.jQuery;
        ['debit', 'credit'].forEach((column) => $(`td.${column}`).each((index, cell) => {
            $(cell).html(this.withoutError(cell));
        }));
    }

    errorRepartition(column, sum, errorSum) {
        const $ = window.jQuery;
        const precision = parseFloat($(`#entry-${column}.decimal`).data('calculate-round'));
        const factor = Math.pow(10, precision);
        const error = Math.abs(Math.round(errorSum * factor));
        let left = error;
        $(`.${column}`).each((index, cell) => {
            const value = parseFloat(this.withoutError(cell)) * factor;
            if (!isNaN(value)) {
                const toCorrect = Math.ceil(Math.min(left, (value / (sum * factor)) * error));
                $(cell).html(Math.round(value + toCorrect) / factor);
                left -= toCorrect;
            }
        });
    }

    evening() {
        const $ = window.jQuery;
        this.resetCorrectedValues();
        if (!$('#total').hasClass('valid')) return;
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
        const $ = window.jQuery;
        const field = $(input).closest('tr').next('tr').find(`td.${column}`);
        const precision = field.data('calculate-round');
        let value = parseFloat($('#journal_entry_real_currency_rate').val()) * parseFloat($(input).val());
        value = Math.round(value * Math.pow(10, precision)) / Math.pow(10, precision);
        field.html(value);
        field.next(`td.${column}-without-error-correction`).html(value);
    }

    convertAll() {
        const $ = window.jQuery;
        ['debit', 'credit'].forEach((column) => $(`.real-${column}`).each((index, input) => this.convert(input, column)));
    }
}
