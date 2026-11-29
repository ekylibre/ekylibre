import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';

// Lock and close forms of a financial year (former backend/financial_years.js):
// - the lock and close buttons need the revised accounts to be confirmed;
// - on closure, the result must be completely allocated (amounts left to
//   allocate shown and checked as allocations are typed).
const $one = (selector) => document.querySelector(selector);
const valueOf = (selector) => parseFloat(($one(selector) || {}).value) || 0;

const allocatedSum = () => [...document.querySelectorAll('input[type=number].allocation')].reduce((sum, input) => sum + parseFloat(input.value) || 0, 0);

const exerciceResults = () => parseFloat(($one('.close-conditions .result .result-amount') || { getAttribute: () => undefined }).getAttribute('data-exercice-results'));

const balanceBetweenResultsAndCarryForward = () => {
    const debit = valueOf('.fieldset-fields .previous_debit_balance');
    const credit = valueOf('.fieldset-fields .previous_credit_balance');
    return (credit - debit + exerciceResults()).toFixed(2);
};

const remainingToAllocate = () => Math.abs(balanceBetweenResultsAndCarryForward()).toFixed(2) - allocatedSum().toFixed(2);

const amountToAllocate = () => {
    const creditCarryForward = valueOf('.fieldset-fields .amount_allocated--carry_forward input');
    if ($one('.previous_debit_balance')) return Math.abs(exerciceResults() - creditCarryForward).toFixed(2);
    return Math.abs(exerciceResults() + creditCarryForward).toFixed(2);
};

const setDisabled = (selector, disabled) => document.querySelectorAll(selector).forEach((button) => {
    if (disabled) button.setAttribute('disabled', 'disabled'); else button.removeAttribute('disabled');
});

const updateCloseButton = () => {
    document.querySelectorAll('.fieldset-fields .amount_allocated .allocated-budget').forEach((budget) => budget.classList.toggle('error', remainingToAllocate() < 0));
    const confirm = $one('#confirm-revised-accounts');
    setDisabled('#close-btn', !(confirm && confirm.checked) || remainingToAllocate() !== 0);
};

const displayTotal = () => {
    document.querySelectorAll('.fieldset-fields .amount_allocated span').forEach((span) => { span.textContent = remainingToAllocate().toFixed(2); });
    updateCloseButton();
};

export default class extends Controller {
    connect() {
        this.unbinds = [
            on(document, 'change', '.lock-table #confirm-revised-accounts', (_event, input) => setDisabled('#lock-btn', !input.checked)),
            on(document, 'change', '.close-table #confirm-revised-accounts', (_event, input) => {
                setDisabled('#close-btn', !input.checked || (!!$one('.amount_allocated') && remainingToAllocate() !== 0));
            }),
        ];
        if ($one('.exercice_result_allocation')) {
            document.querySelectorAll('.fieldset-fields .amount_allocated').forEach((allocated) => {
                allocated.querySelectorAll('span').forEach((span) => { span.textContent = amountToAllocate(); });
                allocated.insertAdjacentHTML('beforeend', `<input type='number' name='sum' id='sum' value='${amountToAllocate()}' class='hidden credit_balance' step='any'>`);
            });
            displayTotal();
            this.unbinds.push(on(document, 'input', '.fieldset-fields .amount_allocated input', displayTotal));
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
