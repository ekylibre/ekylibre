import { Controller } from '@hotwired/stimulus';

// Abilities list of the product nature form (Backend::FormBuilder#abilities_list):
// abilities are added from a select, with selects for their parameters, and
// stored in a hidden field as "ability(param1, param2)" (former
// backend/product_natures.js)
const refreshValue = (ability) => {
    const parameters = ability.querySelectorAll('*[data-ability-parameter]');
    let value = ability.dataset.ability;
    if (parameters.length > 0) {
        const values = [...parameters].map((_parameter, index) => (ability.querySelector(`*[data-ability-parameter='${index}']`) || {}).value);
        value += `(${values.join(', ')})`;
    }
    ability.querySelectorAll('.ability-value').forEach((input) => { input.value = value; });
};

const create = (tag, attributes = {}, content) => {
    const element = document.createElement(tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    if (content != null) element.innerHTML = content;
    return element;
};

export default class extends Controller {
    refresh(event) {
        if (!event.target.matches('select[data-ability-parameter]')) return;
        const ability = event.target.closest('*[data-ability]');
        if (ability) refreshValue(ability);
    }

    add(event) {
        const link = event.target.closest('*[data-add-ability]');
        if (!link) return;
        event.preventDefault();
        event.stopPropagation();
        const select = this.element.querySelector(link.getAttribute('href'));
        const option = select ? select.selectedOptions[0] : null;
        if (!option) return;
        const ability = create('div', { class: 'ability', 'data-ability': option.value });
        ability.append(create('label', {}, option.innerHTML));
        ability.append(create('input', { type: 'hidden', class: 'ability-value', name: link.dataset.addAbility }));
        if (option.dataset.abilityParameters != null) {
            option.dataset.abilityParameters.split(/\s*,\s*/g).forEach((parameter, index) => {
                ability.append(' ');
                const list = this.element.querySelector(`*[data-ability-parameter-list='${parameter}']`);
                ability.append(create('select', { 'data-ability-parameter': index }, list ? list.innerHTML : ''));
            });
        }
        ability.append(create('a', { href: '#', 'data-remove-closest': '.ability' }, '<i></i>'));
        this.element.querySelectorAll('.abilities').forEach((abilities) => abilities.append(ability));
        refreshValue(ability);
    }
}
