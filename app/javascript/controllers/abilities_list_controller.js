import { Controller } from '@hotwired/stimulus';

// Abilities list of the product nature form (Backend::FormBuilder#abilities_list):
// abilities are added from a select, with selects for their parameters, and
// stored in a hidden field as "ability(param1, param2)" (former
// backend/product_natures.js)
const refreshValue = (ability) => {
    const $ = window.jQuery;
    const element = $(ability);
    const parameters = element.find('*[data-ability-parameter]');
    let value = element.data('ability');
    if (parameters.length > 0) {
        const values = parameters.toArray().map((parameter, index) => element.find(`*[data-ability-parameter='${index}']`).val());
        value += `(${values.join(', ')})`;
    }
    element.find('.ability-value').val(value);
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
        const $ = window.jQuery;
        const root = $(this.element);
        const option = root.find(link.getAttribute('href')).find('option:selected');
        const ability = $('<div>', { class: 'ability' });
        ability.attr('data-ability', option.val());
        ability.append($('<label>').html(option.html()));
        ability.append($('<input>').attr('type', 'hidden').attr('class', 'ability-value').attr('name', $(link).data('add-ability')));
        if (option.data('ability-parameters') != null) {
            option.data('ability-parameters').split(/\s*,\s*/g).forEach((parameter, index) => {
                ability.append(' ');
                ability.append($('<select>').attr('data-ability-parameter', index).html(root.find(`*[data-ability-parameter-list='${parameter}']`).html()));
            });
        }
        ability.append($('<a>').attr('href', '#').attr('data-remove-closest', '.ability').html($('<i>')));
        root.find('.abilities').append(ability);
        refreshValue(ability);
    }
}
