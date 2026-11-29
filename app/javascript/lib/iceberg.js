// Items of a form edited in their own form and displayed as text once
// validated (former cocoon/iceberg.js): the line marked with data-iceberg has
// a .item-display and its .nested-item-form, cloned for each edition. The
// line dispatches iceberg:inserted, iceberg:validated and iceberg:cancelled
// (detail: { iceberg, line }).
import { dispatchNested } from 'lib/nested_fields';
import { Selector } from 'lib/selector';
import { setStorageUnitName, toggleValidateButton } from 'lib/forms';
import { dispatch, elements, isVisible, query } from 'lib/dom';

const instances = new WeakMap();

// Iceberg of the line
export function icebergFor(line) {
    return instances.get(elements(line)[0]);
}

const storingDisplayTemplate = (zones, name) => zones.map((zone) => {
    const value = name === 'zone' ? zone.name : `${zone.quantity} ${zone.unit}`;
    return `<p>\n  <span class="storage-${name}">${value}</span>\n</p>`;
}).join('');

const html = (element, value) => {
    if (value instanceof Node) {
        element.replaceChildren(value);
    } else {
        element.innerHTML = value == null ? '' : value;
    }
};

const warning = (message) => {
    const span = document.createElement('span');
    span.className = 'warn-message';
    span.innerHTML = message;
    return span;
};

const checkboxValue = (target) => (target.matches('input[data-warn-if-checked]:checked') ? warning(target.dataset.warnIfChecked) : '');

// data-with-value attributes are compared like jQuery data() parsed them
const parsed = (value) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
};

export class Iceberg {
    constructor(target, mode) {
        this.line = elements(target)[0];
        this.display = this.line.querySelector('.item-display');
        this.bindButtons(this.newForm());
        this.bindEditEvent();
        this.toggleInputVisibility();
        this.setFormSubmitable();
        this.setCocoonFormSubmitable();
        this.retrievePreviousItemValue();
        dispatch(this.line, 'iceberg:inserted', { iceberg: this, line: this.line });
        instances.set(this.line, this);
        if (mode !== 'add' && !this.line.querySelector('.error') && !this.line.querySelector('.prefilled')) {
            this.display.classList.remove('hidden');
            if (this.oldForm()) this.oldForm().remove();
            this.bindSelectorsInitialization((form) => this.interpolate(form));
            if (this.newForm()) this.newForm().classList.add('hidden');
            this.setFormSubmitable();
        }
    }

    bindButtons(form) {
        if (!form) return;
        form.querySelectorAll('[data-validate="item-form"]').forEach((button) => button.addEventListener('click', (event) => {
            this.validate();
            event.preventDefault();
        }));
        form.querySelectorAll('[data-cancel="item-form"]').forEach((button) => button.addEventListener('click', (event) => {
            this.cancel();
            event.preventDefault();
        }));
    }

    bindEditEvent() {
        this.line.querySelectorAll('*[data-edit="item-form"]').forEach((link) => link.addEventListener('click', () => {
            Selector.editedMode = true;
            this.display.classList.add('hidden');
            const old = this.oldForm();
            if (!old) return; // Nothing to edit (the form is already shown)
            const clone = old.cloneNode(true);
            old.before(clone);
            dispatchNested(clone, 'cocoon:after-insert', clone);
            clone.classList.remove('hidden');
            this.bindButtons(this.newForm());
            this.bindEdition(this.oldForm());
            this.bindEdition(this.newForm());
            this.toggleInputVisibility();
            this.setFormSubmitable();
            this.setCocoonFormSubmitable();
            dispatch(this.line, 'iceberg:inserted', { iceberg: this, line: this.line });
            const value = this.line.querySelector('[data-item-value="input.order-unit-amount"]');
            const itemForm = this.line.querySelector('.nested-item-form');
            if (value && itemForm) itemForm.querySelectorAll('.order-unit-amount').forEach((input) => { input.value = value.textContent; });
        }));
    }

    bindEdition(form) {
        if (!form) return;
        form.querySelectorAll('input').forEach((input) => input.addEventListener('input', () => {
            this.setFormSubmitable();
            this.setCocoonFormSubmitable();
        }));
    }

    bindSelectorsInitialization(callback) {
        const form = this.newForm();
        if (!form) return;
        form.querySelectorAll('*[data-selector]').forEach((input) => {
            ['selector:change', 'selector:set', 'selector:initialize'].forEach((name) => input.parentElement.addEventListener(name, () => callback(form)));
        });
    }

    validate() {
        this.interpolate();
        this.display.classList.remove('hidden');
        if (this.oldForm()) this.oldForm().remove();
        if (this.newForm()) this.newForm().classList.add('hidden');
        this.setFormSubmitable();
        dispatch(this.line, 'iceberg:validated', { iceberg: this, line: this.line });
        return this.line;
    }

    interpolate(form = this.newForm()) {
        if (!form) return;
        this.display.querySelectorAll('*[data-item-value]').forEach((element) => {
            const target = query(element.dataset.itemValue, form)[0];
            let value;
            if (!target) {
                value = undefined;
            } else if (target.matches('input[data-use-as-value]')) {
                if (target.value === String(target.dataset.withValue)) {
                    const used = query(target.dataset.useAsValue, form)[0];
                    value = used ? used.value : undefined;
                } else if (target.matches("input[type='radio']")) {
                    value = target.parentElement.textContent;
                } else if (target.matches("input[type='checkbox']")) {
                    value = checkboxValue(target);
                } else {
                    value = target.value;
                }
            } else if (target.matches('input[data-interpolate-if-input]')) {
                const depending = query(target.dataset.interpolateIfInput, form)[0];
                if (depending && depending.matches("input[type='checkbox']")) {
                    value = depending.checked === parsed(target.dataset.withValue) ? target.value : '';
                }
            } else if (target.matches('input:not([data-use-as-value])')) {
                if (target.matches("input[type='radio']")) {
                    value = target.parentElement.textContent;
                } else if (target.matches("input[type='checkbox']")) {
                    value = checkboxValue(target);
                } else {
                    value = target.value;
                }
            } else if (target.matches('[data-interpolate-data-attribute]')) {
                value = target.dataset.interpolateDataAttribute;
            } else {
                value = target.innerHTML;
            }
            html(element, value);
        });
        this.interpolateStoring();
    }

    cancel() {
        if (this.line.querySelectorAll('.nested-item-form').length === 1) {
            this.line.remove();
        } else {
            this.display.classList.remove('hidden');
            if (this.newForm()) this.newForm().remove();
        }
        this.setFormSubmitable();
        dispatch(this.line, 'iceberg:cancelled', { iceberg: this, line: this.line });
        return this.line;
    }

    setFormSubmitable() {
        const editing = [...document.querySelectorAll('.nested-item-form')].some(isVisible);
        document.querySelectorAll('.form-actions .primary').forEach((button) => {
            if (editing) button.setAttribute('disabled', 'disabled'); else button.removeAttribute('disabled');
        });
    }

    setCocoonFormSubmitable() {
        toggleValidateButton(this.line);
        setStorageUnitName(this.line);
    }

    toggleInputVisibility() {
        const targets = (input) => query(input.dataset.inputToShow, this.line);
        const update = (input, shown) => targets(input).forEach((target) => target.classList.toggle('hidden', !shown));
        this.line.querySelectorAll('input[data-input-to-show]').forEach((input) => {
            if (input.matches("input[type='checkbox']")) {
                if (input.checked === parsed(input.dataset.withValue)) update(input, true);
            } else if (input.matches("input[type='radio']:checked") && input.value === String(input.dataset.withValue)) {
                update(input, true);
            }
            input.addEventListener('click', () => {
                if (input.matches("input[type='checkbox']")) {
                    update(input, input.checked === parsed(input.dataset.withValue));
                } else if (input.matches("input[type='radio']")) {
                    update(input, input.value === String(input.dataset.withValue));
                }
            });
        });
    }

    oldForm() {
        return [...this.line.querySelectorAll('.nested-item-form')].find((form) => !isVisible(form));
    }

    newForm() {
        return [...this.line.querySelectorAll('.nested-item-form')].find(isVisible);
    }

    interpolateStoring() {
        const zones = [];
        const form = this.newForm() || this.oldForm();
        if (!form) return;
        const reception = !!this.line.querySelector('#storing-display');
        const valueOf = (container, selector) => (container.querySelector(selector) || {}).value;
        form.querySelectorAll('.storing-fields:not(.removed-nested-fields)').forEach((storing) => zones.push({
            quantity: valueOf(storing, 'input.storing-quantity'),
            unit: reception ? valueOf(storing, 'input.reception-conditionning') : valueOf(storing, 'input.invoice-conditioning'),
            name: valueOf(storing, 'input.parcel-item-storage'),
        }));
        form.querySelectorAll('.role-row--non-merchandise').forEach((row) => {
            const coefficient = row.querySelector('[data-coefficient]');
            zones.push({ quantity: valueOf(row, 'input.reception-quantity'), unit: coefficient ? coefficient.dataset.interpolateDataAttribute : undefined });
        });
        this.line.querySelectorAll('#conditioning-display').forEach((display) => { display.innerHTML = storingDisplayTemplate(zones, 'conditioning'); });
        this.line.querySelectorAll('#storing-display').forEach((display) => { display.innerHTML = storingDisplayTemplate(zones, 'zone'); });
    }

    retrievePreviousItemValue() {
        const lines = this.line.parentElement ? this.line.parentElement.querySelectorAll('.nested-fields') : [];
        if (lines.length <= 1) return;
        const values = {};
        lines[0].querySelectorAll('*[data-remember]').forEach((input) => {
            if (input.matches('.selector-search')) {
                const value = input.parentElement.querySelector('.selector-value');
                values[input.dataset.remember] = value ? value.value : undefined;
            }
        });
        Object.entries(values).forEach(([name, value]) => {
            this.line.querySelectorAll(`*[data-remember=${name}]`).forEach((input) => { input.value = value; });
        });
    }
}
