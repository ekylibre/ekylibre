import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Balance (data-balance="plus - minus" selectors) or difference
// (data-difference) of two sets of fields, updated when they change; a
// balance is never negative (former calcul.js)
const operandsOf = (expression, separator) => expression.split('\\-').join('@DASH@').split(separator).slice(0, 2).map((operand) => operand.split('@DASH@').join('-'));

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const element = $(this.element);
        const round = parseInt(element.data('calculate-round'), 10);
        const balance = element.data('balance') != null;
        const operands = balance ? operandsOf(element.data('balance'), /\s-\s/g) : operandsOf(element.data('difference'), /\s+-\s+/g);
        this.unbind = onJQueryEvents(document, 'change', () => {
            const plus = $(operands[0]).sum();
            const minus = $(operands[1]).sum();
            let result = balance ? Math.max(plus - minus, 0) : plus - minus;
            if (!isNaN(round)) result = parseFloat(result.toFixed(round));
            if (balance) {
                element.numericalValue(result);
            } else {
                window.calcul.changeNumericalValue(element, result);
            }
        }, operands.join(', '));
    }

    disconnect() {
        this.unbind();
    }
}
