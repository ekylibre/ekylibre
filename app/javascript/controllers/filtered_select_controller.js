import { Controller } from '@hotwired/stimulus';
import { hide, show } from 'lib/dom';

// Select whose options are filtered by the values of other fields
// (data-filter-rules, set by the form builder filter option): each rule
// watches a field and gives the options allowed for each of its values
// (former form/filter.js)
export default class extends Controller {
    connect() {
        this.parent = this.element.closest('.field-group');
        this.options = [...this.element.querySelectorAll('option')];
        this.rules = JSON.parse(this.element.dataset.filterRules);
        this.onEmpty = this.element.dataset.filterOnEmpty;
        this.update = this.update.bind(this);
        this.watched = this.rules.flatMap((rule) => {
            rule.watched = [...document.querySelectorAll(rule.watch)];
            return rule.watched;
        });
        this.watched.forEach((watched) => watched.addEventListener('change', this.update));
        this.update();
    }

    disconnect() {
        this.watched.forEach((watched) => watched.removeEventListener('change', this.update));
    }

    update() {
        const validOptions = this.rules.reduce((options, rule) => {
            const watchedValue = rule.watched[0] ? rule.watched[0].value : undefined;
            const validValues = rule.elements[watchedValue] || [];
            const filtered = validValues.length ? options.filter((option) => validValues.includes(option.value)) : [];
            if (filtered.length) return filtered;
            return rule.emptyBehavior === 'all' ? options : [];
        }, this.options.filter((option) => option.value !== ''));
        hide(this.options);
        show(validOptions);
        if (validOptions.length) {
            this.element.value = validOptions[0].value;
        } else {
            show(this.options.filter((option) => option.value === ''));
            this.element.value = '';
        }
        if (!this.parent) return;
        if (this.onEmpty === 'hide' && validOptions.length === 0) {
            hide(this.parent);
        } else {
            show(this.parent);
        }
    }
}
