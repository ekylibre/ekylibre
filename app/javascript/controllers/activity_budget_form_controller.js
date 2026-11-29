import { Controller } from '@hotwired/stimulus';
import { onPageLoad } from 'lib/page_load';
import { nestedItem } from 'lib/nested_fields';
import { changeNumericalValue, numericalValue, toBudgetCurrency } from 'lib/calcul';
import { selectorFor } from 'lib/selector';
import { data, dispatch, hide, on, show, toggle } from 'lib/dom';

// Activity budget form: coefficients of the items according to their
// computation method and the supports, frequencies, main outputs and transfer
// prices of revenues (former backend/activity_budgets.js)
const MAIN_OUTPUT = '.activity_budget_revenues_main_output .checkbox input';
const TRANSFER_PRICE = '.activity_budget_revenues_use_transfer_price .checkbox input';
const SUPPORT_STORAGES = '#supports .support .production_supports_storage input[data-selector]';

const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const one = (root, selector) => (root ? root.querySelector(selector) : null);
// Previous or next sibling matching the selector (jQuery prev() and next())
const prev = (element, selector) => {
    const sibling = element ? element.previousElementSibling : null;
    return sibling && sibling.matches(selector) ? sibling : null;
};
const next = (element, selector) => {
    const sibling = element ? element.nextElementSibling : null;
    return sibling && sibling.matches(selector) ? sibling : null;
};
const formatAmounts = (amounts) => amounts.forEach((amount) => { amount.innerHTML = toBudgetCurrency(numericalValue(amount)); });

export default class extends Controller {
    connect() {
        const bind = (events, selector, handler) => on(this.element, events, selector, (event, element) => handler(element, event));
        this.unbinds = [
            bind('change keyup', '.budget .computation-method', (select) => this.methodChanged(select)),
            bind('change', '#supports-quantity', (input) => {
                this.updateCoefficients(input.closest('form'));
                this.toggleSupports(input);
            }),
            bind('cocoon:after-remove', '.budget', (budget) => this.updateCoefficients(budget.closest('form'))),
            bind('cocoon:before-remove', '.budget-items', (_items, event) => {
                const frequencies = next(nestedItem(event), '.frequencies');
                if (frequencies) frequencies.remove();
            }),
            bind('cocoon:after-insert', '.budgets', (budgets) => all(budgets, '.budget select.computation-method').forEach((select) => dispatch(select, 'change'))),
            bind('cocoon:after-insert', '.budget-items', (items) => {
                formatAmounts(all(items, '.budget-amount'));
                if (numericalValue(document.querySelector('#supports-quantity')) <= 0) hide(document.querySelectorAll('.required-support'));
            }),
            bind('change', '.v-budget-frequency', (select) => {
                const option = select.selectedOptions[0];
                const frequency = { per_month: 12, per_day: 365 }[option ? option.value : undefined];
                const row = prev(select.closest('.noHover'), '*');
                all(row, '.budget-frequency').forEach((cell) => { cell.textContent = frequency === undefined ? 1 : frequency; });
            }),
            bind('keyup', '.v-budget-repetition', (input) => {
                const row = prev(input.closest('.noHover'), '*');
                all(row, '.budget-repetition').forEach((cell) => { cell.textContent = input.value; });
            }),
            bind('selector:change', SUPPORT_STORAGES, (input) => this.updateAllProductUnrollURL(input.closest('form'))),
            bind('cocoon:after-insert', '#supports', (supports) => this.updateAllProductUnrollURL(supports.closest('form'))),
            bind('change', MAIN_OUTPUT, (input) => dispatch(input, 'main_output:set')),
            bind('change', '.budget-total .amount', () => document.querySelectorAll(TRANSFER_PRICE).forEach((input) => this.updateTransferPrice(input))),
            bind('change', TRANSFER_PRICE, (input) => {
                this.changeTransferPriceDisplay(input, input.checked);
                toggle(all(input.closest('.transfered-activity'), '.transfered-to-activity'), input.checked);
            }),
            bind('main_output:set', MAIN_OUTPUT, (input) => this.mainOutputSet(input)),
        ];
        // Once the selectors are set up
        this.cancelSetUp = onPageLoad(() => this.setUp());
    }

    disconnect() {
        this.cancelSetUp();
        this.unbinds.forEach((unbind) => unbind());
    }

    setUp() {
        const root = this.element;
        all(root, '#supports-quantity').forEach((input) => this.toggleSupports(input));
        formatAmounts(all(root, '.budget-amount'));
        all(root, MAIN_OUTPUT).forEach((input) => dispatch(input, 'main_output:set'));
        all(root, TRANSFER_PRICE).forEach((input) => {
            if (input.checked) show(all(input.closest('.transfered-activity'), '.transfered-to-activity'));
            this.changeTransferPriceDisplay(input, input.checked);
        });
        all(root, '.budget-locked').forEach((locked) => {
            if (locked.value !== 'true') return;
            const budget = locked.closest('.budget');
            budget.classList.add('budget-item-locked');
            const frequencies = next(budget, '.frequencies');
            if (frequencies) frequencies.classList.add('budget-item-locked');
        });
        // Final values are computed again to ensure that all numbers are clear
        all(root, '#revenues-amount, #expenses-amount').forEach((element) => dispatch(element, 'change'));
    }

    coefficient(form, method) {
        if (method === 'per_production_support') return all(form, '#supports .support.nested-fields').length;
        if (method === 'per_working_unit') return numericalValue(one(form, '#supports-quantity'));
        return 1;
    }

    // The quantity is adjusted to keep the total amount
    methodChanged(select) {
        const budget = select.closest('.budget');
        const coeff = this.coefficient(budget.closest('form'), select.value);
        numericalValue(one(budget, '.budget-coeff'), coeff);
        const quantityValue = numericalValue(one(budget, '.budget-amount')) / numericalValue(one(budget, '.budget-unit-amount'));
        const quantity = one(budget, '.budget-quantity');
        if (!quantity) return;
        if (quantityValue > 0) {
            const round = data(quantity, 'calculateRound') != null ? data(quantity, 'calculateRound') : 3;
            numericalValue(quantity, (quantityValue / coeff).toFixed(round));
        }
        dispatch(quantity, 'change');
    }

    updateCoefficients(form) {
        all(form, '.computation-method').forEach((select) => {
            changeNumericalValue(one(select.closest('.budget'), '.budget-coeff'), this.coefficient(form, select.value));
        });
    }

    toggleSupports(input) {
        const form = input.closest('form');
        if (numericalValue(input) > 0) {
            form.classList.add('with-some-supports');
        } else {
            form.classList.remove('with-some-supports');
            hide(document.querySelectorAll('.required-support'));
        }
    }

    updateAllProductUnrollURL(form) {
        all(form, SUPPORT_STORAGES).forEach((input) => this.updateProductUnrollURL(input));
    }

    updateProductUnrollURL(support) {
        const form = support.closest('form');
        let url = '/backend/products/unroll?scope[supportables]=true';
        const variant = one(form, '#production_support_variant_id');
        const variantId = variant && selectorFor(variant) ? selectorFor(variant).value() : null;
        if (variantId != null) url += `&scope[of_variant]=${variantId}`;
        all(form, SUPPORT_STORAGES).forEach((input) => {
            if (input !== support && input.widgetInitialized) {
                const value = selectorFor(input).value();
                if (value != null) url += `&exclude[]=${value}`;
            }
        });
        const selector = selectorFor(support);
        selector.url(url);
        selector.check();
    }

    // Only one revenue is the main output, which can use a transfer price
    mainOutputSet(input) {
        const frequencies = input.closest('.frequencies');
        const transfered = next(frequencies, '.transfered-activity');
        if (input.checked) {
            if (document.querySelectorAll(`${MAIN_OUTPUT}:checked`).length > 1) {
                document.querySelectorAll(MAIN_OUTPUT).forEach((output) => {
                    output.checked = false;
                    dispatch(output, 'change');
                });
                input.checked = true;
            }
            show(all(frequencies, '.transfer-price'));
            show(all(transfered, '.use-transfer-price'));
            all(frequencies, TRANSFER_PRICE).forEach((price) => dispatch(price, 'change'));
        } else {
            all(transfered, TRANSFER_PRICE).forEach((price) => {
                price.checked = false;
                dispatch(price, 'change');
            });
            hide(all(transfered, '.use-transfer-price'));
            hide(all(frequencies, '.transfer-price'));
        }
    }

    updateTransferPrice(element) {
        const transfered = element ? element.closest('.transfered-activity') : null;
        const frequencies = prev(transfered, '.frequencies');
        const budget = prev(frequencies, '.budget');
        const trueValue = (amount) => parseFloat(data(amount, 'trueValue'));
        const sum = (selector) => [...document.querySelectorAll(selector)].reduce((total, amount) => total + trueValue(amount), 0);
        const expenses = sum('.expense-amount');
        const revenues = sum('.revenue-amount') - trueValue(one(budget, '.revenue-amount'));
        const quantity = parseFloat((one(budget, '.budget-quantity') || {}).value);
        const coefficientField = document.querySelector('.budget-coeff');
        const coefficient = coefficientField && coefficientField.value ? coefficientField.value : 1;
        let transferPrice = (expenses - revenues) / (coefficient * quantity);
        transferPrice = Number.isFinite(transferPrice) ? transferPrice : 0.00;
        all(frequencies, '.transfer-price-box').forEach((box) => { box.innerHTML = toBudgetCurrency(transferPrice); });
        all(frequencies, '.v-transfer-price').forEach((price) => price.setAttribute('value', transferPrice));
        if (element && element.checked) {
            all(budget, '.activity_budget_revenues_unit_amount span input').forEach((price) => {
                price.setAttribute('value', transferPrice);
                price.value = transferPrice;
            });
        }
        return transferPrice;
    }

    changeTransferPriceDisplay(element, state) {
        const transfered = element.closest('.transfered-activity');
        const transferPrice = this.updateTransferPrice(one(transfered, '.use-transfer-price'));
        const budget = prev(prev(transfered, '.frequencies'), '.budget');
        all(budget, '.activity_budget_revenues_unit_amount span input').forEach((price) => {
            if (state) {
                price.setAttribute('value', transferPrice);
                price.value = transferPrice;
                price.readOnly = true;
                price.style.background = 'lightgray';
            } else {
                price.readOnly = false;
                price.style.background = 'none';
            }
        });
    }
}
