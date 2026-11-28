import { Controller } from '@hotwired/stimulus';
import autocomplete from 'autocompleter';

// Text input suggesting values from its data-autocomplete URL (?q=, JSON
// list of values, see the Autocomplete concern), former form/autocomplete.js
// with typeahead
export default class extends Controller {
    connect() {
        const url = this.element.dataset.autocomplete;
        this.completer = autocomplete({
            input: this.element,
            className: 'tt-menu',
            debounceWaitMs: 200,
            disableAutoSelect: true,
            fetch: (text, update) => {
                fetch(`${url}${url.includes("?") ? "&" : "?"}q=${encodeURIComponent(text)}`, { headers: { Accept: 'application/json' } })
                    .then((response) => response.json())
                    .then((items) => update(items.slice(0, 10).map((item) => { const value = typeof item === 'string' ? item : item.value; return { label: value, value }; })))
                    .catch(() => update([]));
            },
            render: (item) => {
                const suggestion = document.createElement('div');
                suggestion.className = 'tt-suggestion';
                suggestion.textContent = item.label;
                return suggestion;
            },
            onSelect: (item) => {
                this.element.value = item.value;
                this.element.dispatchEvent(new Event('change', { bubbles: true }));
            },
        });
        this.element.setAttribute('typeaheadloaded', 'yes');
    }

    disconnect() {
        if (this.completer) this.completer.destroy();
    }
}
