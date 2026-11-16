import { Controller } from '@hotwired/stimulus';

// Text input suggesting values from its data-autocomplete URL with typeahead
// and Bloodhound (former form/autocomplete.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const element = $(this.element);
        if (element.closest('.twitter-typeahead').length > 0) return;
        const completer = new window.Bloodhound({
            datumTokenizer: window.Bloodhound.tokenizers.obj.whitespace('value'),
            queryTokenizer: window.Bloodhound.tokenizers.whitespace,
            remote: {
                url: `${element.data('autocomplete')}?q=%QUERY`,
                wildcard: '%QUERY',
            },
        });
        element.typeahead(null, { source: completer, limit: 10 });
        element.attr('typeaheadloaded', 'yes');
    }
}
