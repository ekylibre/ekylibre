import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Issues of a yield observation form (observation and crops issues, in .issues
// containers): an added issue only offers the natures of the category
// selected in select#issue_nature_category (former backend/yield_observations.js)
export default class extends Controller {
    connect() {
        // cocoon triggers its events with jQuery
        this.unbind = onJQueryEvents(document, 'cocoon:after-insert', (event, insertedItem) => this.filter(insertedItem), '.issues');
    }

    disconnect() {
        this.unbind();
    }

    filter(insertedItem) {
        const $ = window.jQuery;
        const category = $('select#issue_nature_category').find('option:selected').attr('value');
        insertedItem.find('.issue-category').html(category);
        insertedItem.find('select').find('option').each(function () {
            if ($(this).data('category') !== category) $(this).remove();
        });
    }
}
