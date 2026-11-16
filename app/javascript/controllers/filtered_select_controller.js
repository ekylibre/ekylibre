import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Select whose options are filtered by the values of other fields
// (data-filter-rules, set by the form builder filter option): each rule
// watches a field and gives the options allowed for each of its values
// (former form/filter.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.$element = $(this.element);
        this.$parent = this.$element.closest('.control-group');
        this.$options = this.$element.find('option');
        this.rules = this.$element.data('filter-rules');
        this.onEmpty = this.$element.data('filter-on-empty');
        this.unbinds = this.rules.map((rule) => {
            rule.$watched = $(rule.watch);
            return rule.$watched.toArray().map((watched) => onJQueryEvents(watched, 'change', () => this.update()));
        }).flat();
        this.update();
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    update() {
        const $ = window.jQuery;
        const validOptions = this.rules.reduce((elements, rule) => {
            const validValues = rule.elements[rule.$watched.val()] || [];
            const filtered = validValues.length ? Array.from(elements).filter((e) => validValues.includes(e.value)) : [];
            if (filtered.length) return filtered;
            return rule.emptyBehavior === 'all' ? elements : [];
        }, this.$options.not('[value=""]'));
        this.$options.hide();
        $(validOptions).show();
        if (validOptions.length) {
            this.$element.val(validOptions[0].value);
        } else {
            this.$element.find('[value=""]').show();
            this.$element.val('');
        }
        if (this.onEmpty === 'hide' && validOptions.length === 0) {
            this.$parent.hide();
        } else {
            this.$parent.show();
        }
    }
}
