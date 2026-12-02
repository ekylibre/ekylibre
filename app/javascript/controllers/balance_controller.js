import { Controller } from '@hotwired/stimulus';
import { changeNumericalValue, numericalValue, sum } from 'lib/calcul';
import { on } from 'lib/dom';

// Balance (data-balance="plus - minus" selectors) or difference
// (data-difference) of two sets of fields, updated when they change; a
// balance is never negative (former calcul.js)
const operandsOf = (expression, separator) => expression.split('\\-').join('@DASH@').split(separator).slice(0, 2).map((operand) => operand.split('@DASH@').join('-'));

export default class extends Controller {
    connect() {
        const element = this.element;
        const round = parseInt(element.dataset.calculateRound, 10);
        const balance = element.dataset.balance != null;
        const operands = balance ? operandsOf(element.dataset.balance, /\s-\s/g) : operandsOf(element.dataset.difference, /\s+-\s+/g);
        this.unbind = on(document, 'change', operands.join(', '), () => {
            const plus = sum(document.querySelectorAll(operands[0]));
            const minus = sum(document.querySelectorAll(operands[1]));
            let result = balance ? Math.max(plus - minus, 0) : plus - minus;
            if (!Number.isNaN(round)) result = parseFloat(result.toFixed(round));
            if (balance) {
                numericalValue(element, result);
            } else {
                changeNumericalValue(element, result);
            }
        });
    }

    disconnect() {
        this.unbind();
    }
}
