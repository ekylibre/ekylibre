import { Controller } from '@hotwired/stimulus';
import { onDocumentEvents } from 'lib/document_events';
import { displayDetails, filterableUnroll } from 'lib/selector_filters';
import { refresh as refreshBehaviours, register as registerBehaviour } from 'services/behave';

// Global controller (on the layout body): input[data-selector] are selectors
// (lib/selector), registered once as a Behave behaviour like in the former
// selector.js: new ones are set up with the AJAX contents, cocoon insertions,
// modals and Turbo visits.
// The selected record updates the data-selector-update elements, the details
// of data-add-details selectors and the selectors it filters
// (data-filter-unroll); one selector menu is opened at once.
let registered = false;

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        if (!registered) {
            registered = true;
            // Behaviours (selectors set up) are refreshed with the new contents
            $(document).ajaxComplete(refreshBehaviours);
            $(document).on('cocoon:after-insert turbo:load', refreshBehaviours);
            registerBehaviour(document, 'input[data-selector]', () => $('input[data-selector]').each((_index, input) => $(input).selector()));
        }
        this.unbind = onDocumentEvents([
            ['selector:change', null, (event, value) => this.updateFromSelection(event, value)],
            ['cocoon:after-insert', null, (_event, newRow) => {
                const detailedInput = $(newRow).find('[data-add-details]');
                $(detailedInput.data('add-details-on')).on('change', () => displayDetails(detailedInput));
            }],
            ['selector:change', '[data-filter-unroll]', (event, _a, _b, options = {}) => filterableUnroll.filter($(event.currentTarget), options || {})],
            ['selector:menu-opened', '.selector', (event) => {
                $('.selector').not(event.currentTarget).each((_index, selector) => $($(selector).find('input[data-selector]').get(0)).selector('close'));
            }],
        ]);
    }

    disconnect() {
        this.unbind();
    }

    updateFromSelection(event, value) {
        const $ = window.jQuery;
        $('*[data-selector-update]').each((_index, element) => {
            const target = $(element);
            const source = target.closest(target.data('selector-use-closest')).find(`*[data-selector-id='${target.data('selector-update')}']`)[0];
            if (source === event.target && value) target.html($(value).data(`item-${target.data('selector-update-with')}`));
        });
        $('*[data-add-details]').each((_index, element) => {
            if (value && element === event.target) displayDetails($(element));
        });
    }
}
