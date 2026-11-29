// Calculation library (former calcul.js): number formatting, numerical
// values of fields and elements, and calculations described by data-use,
// data-calculate, data-calculate-round, data-divide-by and data-use-closest
// attributes. Also installed on window.calcul for the plugins. The behaviours
// using it are the calculation, balance (data-balance and data-difference),
// check-positive, equality-validation and auto-calculate Stimulus controllers.
import { dispatch, elements, query } from 'lib/dom';

const first = (target) => elements(target)[0];

// Formats a number to be read properly
export function formatNumber(value, decimal, separator, thousand) {
    let deci = Math.round(10 ** decimal * (Math.abs(value) - Math.floor(Math.abs(value))));
    let val = Math.floor(Math.abs(value));
    if (decimal === 0 || deci === 10 ** decimal) {
        val = Math.floor(Math.abs(value));
        deci = 0;
    }
    let valFormat = `${val}`;
    const nb = valFormat.length;
    for (let i = 1; i < 4; i += 1) {
        if (val >= 10 ** (3 * i)) valFormat = valFormat.substring(0, nb - 3 * i) + thousand + valFormat.substring(nb - 3 * i);
    }
    if (decimal > 0) valFormat = `${valFormat}${separator}${'0'.repeat(Math.max(decimal - deci.toString().length, 0))}${deci}`;
    if (parseFloat(value) < 0) valFormat = `-${valFormat}`;
    return valFormat;
}

// Formats a number simply
export function formatNumber2(value, precision, separator) {
    if (Number.isNaN(Number(value))) return 'NaN';
    const splitted = Math.abs(value).toString().split(/\./g);
    const integers = splitted[0].replace(/^0+[1-9]+/g, '');
    let decimals = (splitted[1] || '').replace(/0+$/g, '');
    if (decimals.length > precision) decimals = decimals.substring(0, precision);
    while (decimals.length < precision) decimals += '0';
    let formatted = integers;
    if (!/^\s*$/.test(decimals)) formatted = `${formatted}${separator}${decimals}`;
    return value < 0 ? `-${formatted}` : formatted;
}

// Displays a number with money presentation
export const toCurrency = (value) => formatNumber2(value, 2, '.', '');

export function toBudgetCurrency(value) {
    if (Math.abs(value) > 100) return parseInt(value, 10).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return formatNumber2(value, 2, '.', '');
}

// Raw value of a field (selected option, data-value attribute of the selected
// option, input value) or of an element (HTML)
export function extractNumericalValue(target) {
    const element = first(target);
    if (!element) return '0.0';
    let value;
    if (element.matches('select[data-value]')) {
        value = element.selectedOptions[0] ? element.selectedOptions[0].getAttribute(`data-${element.dataset.value}`) : undefined;
    } else if (element.matches('select')) {
        value = element.selectedOptions[0] ? element.selectedOptions[0].getAttribute('value') : undefined;
    } else if (element.matches('input')) {
        value = element.value;
    } else {
        value = element.innerHTML;
    }
    return value === undefined || value === null ? '0.0' : value;
}

// Numerical value of the (first) element, or sets it when newValue is a number
export function numericalValue(target, newValue) {
    const element = first(target);
    if (newValue === undefined || newValue === null || Number.isNaN(Number(newValue))) {
        if (!element) return 0;
        let value = extractNumericalValue(element);
        const coeff = /^\s*-/.test(value) ? -1 : 1;
        const commas = value.split(/,/g);
        const points = value.split(/\./g);
        if (commas.length === 2 && points.length !== 2) { // Metric notation
            value = value.replace(/\./g, '').replace(/,/g, '.');
        } else if (commas.length === 2 && points.length === 2 && commas[0].length > points[0].length) {
            value = value.replace(/\./g, '').replace(/,/g, '.');
        } else {
            value = value.replace(/,/g, '');
        }
        value = parseFloat(value.replace(/[^0-9.]*/g, ''));
        return Number.isNaN(value) ? 0 : value * coeff;
    }
    if (!element) return element;
    if (element.matches('input')) {
        element.value = toCurrency(newValue);
    } else if (element.dataset.format === 'budget') {
        element.innerHTML = toBudgetCurrency(newValue);
        element.dataset.trueValue = newValue;
    } else {
        element.innerHTML = toCurrency(newValue);
    }
    return element;
}

// Sum of the numerical values of the elements
export function sum(target) {
    return elements(target).reduce((total, element) => total + numericalValue(element), 0);
}

// Formerly meant to tell if no calculation uses the element, it always
// answered true (it compared a DOM element to a jQuery object): kept as is
export function isCalculationResult() {
    return true;
}

// Changes the value and dispatches change if it is really different
export function changeNumericalValue(target, result, force = false) {
    elements(target).slice(0, 1).forEach((element) => {
        if (numericalValue(element) !== result || force) {
            numericalValue(element, result);
            dispatch(element, 'change');
        }
    });
    return target;
}

// Calculates the result described by the data-use… attributes
export function calculate(target, force = false) {
    const element = first(target);
    if (!element) return 0;
    let use = element.dataset.use;
    if (use == null) return numericalValue(element);
    const closest = element.dataset.useClosest;
    if (closest == null) {
        use = query(use);
    } else {
        const container = element.closest(closest);
        use = container ? query(use, container) : [];
    }
    const calculation = element.dataset.calculate;
    let result;
    if (calculation === 'multiplication' || calculation === 'mul') {
        result = use.reduce((total, used) => total * calculate(used), 1);
    } else { // Sum by default
        result = use.reduce((total, used) => total + calculate(used), 0);
    }
    if (element.dataset.divideBy) result /= calculate(query(element.dataset.divideBy)[0]);
    const round = parseInt(element.dataset.calculateRound, 10);
    if (!Number.isNaN(round)) result = parseFloat(result.toFixed(round));
    changeNumericalValue(element, result, force);
    return result;
}

export function autoCalculate() {
    document.querySelectorAll('*[data-use][data-auto-calculate]').forEach((element) => calculate(element, false));
}

// Marks the element valid when the numerical values of the selector are
// equal (or different), invalid otherwise; change is dispatched when it
// changes
export function computeValidity(target, selector, difference = false) {
    const values = query(selector).map((field) => numericalValue(field));
    const equality = values.every((value) => value === values[0]) !== difference;
    elements(target).forEach((element) => {
        const { classList } = element;
        if (classList.contains('valid') && !equality) {
            classList.replace('valid', 'invalid');
            dispatch(element, 'change');
        } else if (classList.contains('invalid') && equality) {
            classList.replace('invalid', 'valid');
            dispatch(element, 'change');
        } else {
            classList.add(equality ? 'valid' : 'invalid');
        }
    });
}

// window.calcul for the plugins
export function install(C) {
    Object.assign(C, {
        formatNumber, formatNumber2, toCurrency, toBudgetCurrency, autoCalculate, changeNumericalValue,
        calculate(force) { return calculate(this, force); },
    });
}
