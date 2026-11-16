import { Controller } from '@hotwired/stimulus';

// Lock and close forms of a financial year (former backend/financial_years.js):
// - the lock and close buttons need the revised accounts to be confirmed;
// - on closure, the result must be completely allocated (amounts left to
//   allocate shown and checked as allocations are typed).
const $ = (...args) => window.jQuery(...args);

const allocatedSum = () => $('input[type=number].allocation').toArray().reduce((sum, input) => sum + parseFloat(input.value) || 0, 0);

const exerciceResults = () => parseFloat($('.close-conditions .result').find('.result-amount').attr('data-exercice-results'));

const balanceBetweenResultsAndCarryForward = () => {
    const debit = parseFloat($('.fieldset-fields .previous_debit_balance').val()) || 0;
    const credit = parseFloat($('.fieldset-fields .previous_credit_balance').val()) || 0;
    return (credit - debit + exerciceResults()).toFixed(2);
};

const remainingToAllocate = () => Math.abs(balanceBetweenResultsAndCarryForward()).toFixed(2) - allocatedSum().toFixed(2);

const amountToAllocate = () => {
    const creditCarryForward = parseFloat($('.fieldset-fields .amount_allocated--carry_forward').find('input').val()) || 0;
    if ($('.previous_debit_balance').length) return Math.abs(exerciceResults() - creditCarryForward).toFixed(2);
    return Math.abs(exerciceResults() + creditCarryForward).toFixed(2);
};

const updateCloseButton = () => {
    $('.fieldset-fields .amount_allocated .allocated-budget').toggleClass('error', remainingToAllocate() < 0);
    $('#close-btn').attr('disabled', !$('#confirm-revised-accounts').prop('checked') || remainingToAllocate() !== 0);
};

const displayTotal = () => {
    $('.fieldset-fields .amount_allocated').find('span').text(remainingToAllocate().toFixed(2));
    updateCloseButton();
};

export default class extends Controller {
    connect() {
        this.listeners = [];
        this.on($('.lock-table #confirm-revised-accounts'), 'change', function () {
            $('#lock-btn').attr('disabled', !$(this).is(':checked'));
        });
        this.on($('.close-table #confirm-revised-accounts'), 'change', function () {
            const disabled = !$(this).is(':checked') || ($('.amount_allocated').length > 0 && remainingToAllocate() !== 0);
            $('#close-btn').attr('disabled', disabled);
        });
        if ($('.exercice_result_allocation').length) {
            const amountAllocated = $('.fieldset-fields .amount_allocated');
            amountAllocated.find('span').text(amountToAllocate());
            amountAllocated.append(`<input type='number' name='sum' id='sum' value='${amountToAllocate()}' class='hidden credit_balance' step='any'>`);
            displayTotal();
            this.on($(document), 'input', displayTotal, '.fieldset-fields .amount_allocated input');
        }
    }

    disconnect() {
        this.listeners.forEach(([element, event, handler, selector]) => element.off(event, selector, handler));
    }

    on(element, event, handler, selector = null) {
        element.on(event, selector, handler);
        this.listeners.push([element, event, handler, selector]);
    }
}
