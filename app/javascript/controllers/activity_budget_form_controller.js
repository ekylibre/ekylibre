import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Activity budget form: coefficients of the items according to their
// computation method and the supports, frequencies, main outputs and transfer
// prices of revenues (former backend/activity_budgets.js)
const MAIN_OUTPUT = '.activity_budget_revenues_main_output .checkbox input';
const TRANSFER_PRICE = '.activity_budget_revenues_use_transfer_price .checkbox input';
const SUPPORT_STORAGES = '#supports .support .production_supports_storage input[data-selector]';

const currency = (value) => window.calcul.toBudgetCurrency(value);

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const on = (events, selector, handler) => onJQueryEvents(this.element, events, function (event, ...args) {
            return handler($(this), event, ...args);
        }, selector);
        this.unbinds = [
            on('change keyup', '.budget .computation-method', (select) => this.methodChanged(select)),
            on('change', '#supports-quantity', (input) => {
                this.updateCoefficients(input.closest('form'));
                this.toggleSupports(input);
            }),
            on('cocoon:after-remove', '.budget', (budget) => this.updateCoefficients(budget.closest('form'))),
            on('cocoon:before-remove', '.budget-items', (_items, _event, row) => row.next('.frequencies').remove()),
            on('cocoon:after-insert', '.budgets', (budgets) => budgets.find('.budget select.computation-method').trigger('change')),
            on('cocoon:after-insert', '.budget-items', (items) => {
                items.find('.budget-amount').each((_index, amount) => $(amount).html(currency($(amount).numericalValue())));
                if ($('#supports-quantity').numericalValue() <= 0) $('.required-support').hide();
            }),
            on('change', '.v-budget-frequency', (select) => {
                const frequency = { per_month: 12, per_day: 365 }[select.find(':selected').val()];
                select.closest('.noHover').prev().find('.budget-frequency').text(frequency === undefined ? 1 : frequency);
            }),
            on('keyup', '.v-budget-repetition', (input) => input.closest('.noHover').prev().find('.budget-repetition').text(input.val())),
            on('selector:change', SUPPORT_STORAGES, (input) => this.updateAllProductUnrollURL(input.closest('form'))),
            on('cocoon:after-insert', '#supports', (supports) => this.updateAllProductUnrollURL(supports.closest('form'))),
            on('change', MAIN_OUTPUT, (input) => input.trigger('main_output:set')),
            on('change', '.budget-total .amount', () => $(TRANSFER_PRICE).each((_index, input) => this.updateTransferPrice($(input)))),
            on('change', TRANSFER_PRICE, (input) => {
                this.changeTransferPriceDisplay(input, input.is(':checked'));
                input.closest('.transfered-activity').find('.transfered-to-activity').toggle(input.is(':checked'));
            }),
            on('main_output:set', MAIN_OUTPUT, (input) => this.mainOutputSet(input)),
        ];
        // Once the other controllers of the form are connected and the
        // selectors are set up
        $(() => { this.setup = setTimeout(() => this.setUp(), 0); });
    }

    disconnect() {
        clearTimeout(this.setup);
        this.unbinds.forEach((unbind) => unbind());
    }

    setUp() {
        const $ = window.jQuery;
        const root = $(this.element);
        root.find('#supports-quantity').each((_index, input) => this.toggleSupports($(input)));
        root.find('.budget-amount').each((_index, amount) => $(amount).html(currency($(amount).numericalValue())));
        root.find(MAIN_OUTPUT).trigger('main_output:set');
        root.find(TRANSFER_PRICE).each((_index, input) => {
            if ($(input).is(':checked')) $(input).closest('.transfered-activity').find('.transfered-to-activity').show();
            this.changeTransferPriceDisplay($(input), $(input).is(':checked'));
        });
        root.find('.budget-locked').each((_index, locked) => {
            if ($(locked).val() === 'true') {
                $(locked).closest('.budget').addClass('budget-item-locked');
                $(locked).closest('.budget').next('.frequencies').addClass('budget-item-locked');
            }
        });
        // Final values are computed again to ensure that all numbers are clear
        root.find('#revenues-amount, #expenses-amount').trigger('change');
    }

    coefficient(form, method) {
        if (method === 'per_production_support') return form.find('#supports .support.nested-fields').length;
        if (method === 'per_working_unit') return form.find('#supports-quantity').numericalValue();
        return 1;
    }

    // The quantity is adjusted to keep the total amount
    methodChanged(select) {
        const budget = select.closest('.budget');
        const coeff = this.coefficient(budget.closest('form'), select.val());
        budget.find('.budget-coeff').numericalValue(coeff);
        const quantityValue = budget.find('.budget-amount').numericalValue() / budget.find('.budget-unit-amount').numericalValue();
        const quantity = budget.find('.budget-quantity');
        if (quantityValue > 0) {
            const round = quantity.data('calculate-round') != null ? quantity.data('calculate-round') : 3;
            quantity.numericalValue((quantityValue / coeff).toFixed(round));
        }
        quantity.trigger('change');
    }

    updateCoefficients(form) {
        const $ = window.jQuery;
        form.find('.computation-method').each((_index, select) => {
            window.calcul.changeNumericalValue($(select).closest('.budget').find('.budget-coeff'), this.coefficient(form, $(select).val()));
        });
    }

    toggleSupports(input) {
        const form = input.closest('form');
        if (input.numericalValue() > 0) {
            form.addClass('with-some-supports');
        } else {
            form.removeClass('with-some-supports');
            window.jQuery('.required-support').hide();
        }
    }

    updateAllProductUnrollURL(form) {
        const $ = window.jQuery;
        form.find(SUPPORT_STORAGES).each((_index, input) => this.updateProductUnrollURL($(input)));
    }

    updateProductUnrollURL(support) {
        const $ = window.jQuery;
        const form = support.closest('form');
        let url = '/backend/products/unroll?scope[supportables]=true';
        const variantId = form.find('#production_support_variant_id').first().selector('value');
        if (variantId != null) url += `&scope[of_variant]=${variantId}`;
        form.find(SUPPORT_STORAGES).each((_index, input) => {
            if (input !== support.get(0) && $(input).prop('widgetInitialized')) {
                const value = $(input).selector('value');
                if (value != null) url += `&exclude[]=${value}`;
            }
        });
        support.selector();
        support.selector('url', url);
        support.selector('check');
    }

    // Only one revenue is the main output, which can use a transfer price
    mainOutputSet(input) {
        const $ = window.jQuery;
        const frequencies = input.closest('.frequencies');
        if (input.is(':checked')) {
            if ($(`${MAIN_OUTPUT}:checked`).length > 1) {
                $(MAIN_OUTPUT).prop('checked', false).trigger('change');
                input.prop('checked', true);
            }
            frequencies.find('.transfer-price').show();
            frequencies.next('.transfered-activity').find('.use-transfer-price').show();
            frequencies.find(TRANSFER_PRICE).trigger('change');
        } else {
            frequencies.next('.transfered-activity').find(TRANSFER_PRICE).prop('checked', false).trigger('change');
            frequencies.next('.transfered-activity').find('.use-transfer-price').hide();
            frequencies.find('.transfer-price').hide();
        }
    }

    updateTransferPrice(element) {
        const $ = window.jQuery;
        const frequencies = element.closest('.transfered-activity').prev('.frequencies');
        const budget = frequencies.prev('.budget');
        const sum = (selector) => $(selector).toArray().reduce((total, amount) => total + parseFloat($(amount).data('trueValue')), 0);
        const expenses = sum('.expense-amount');
        const revenues = sum('.revenue-amount') - budget.find('.revenue-amount').data('trueValue');
        const quantity = parseFloat(budget.find('.budget-quantity').val());
        const coefficient = $('.budget-coeff').val() ? $('.budget-coeff').val() : 1;
        let transferPrice = (expenses - revenues) / (coefficient * quantity);
        transferPrice = $.isNumeric(transferPrice) ? transferPrice : 0.00;
        frequencies.find('.transfer-price-box').html(currency(transferPrice));
        frequencies.find('.v-transfer-price').attr('value', transferPrice);
        if (element.is(':checked')) {
            budget.find('.activity_budget_revenues_unit_amount span input').attr('value', transferPrice).prop('value', transferPrice);
        }
        return transferPrice;
    }

    changeTransferPriceDisplay(element, state) {
        const transferPrice = this.updateTransferPrice(element.closest('.transfered-activity').find('.use-transfer-price'));
        const price = element.closest('.transfered-activity').prev('.frequencies').prev('.budget').find('.activity_budget_revenues_unit_amount span input');
        if (state) {
            price.attr('value', transferPrice).val(transferPrice);
            price.prop('readonly', true).css('background', 'lightgray');
        } else {
            price.prop('readonly', false).css('background', 'none');
        }
    }
}
