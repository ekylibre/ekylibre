import { Controller } from '@hotwired/stimulus';

// Bootstrap popovers (former simple_calendar.js): elements with data-content
// show it on hover, other elements (data-toggle="popover") show the content of
// the element their href targets on click.
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const element = $(this.element);
        if (this.element.hasAttribute('data-content')) {
            element.popover({ trigger: 'hover', placement: 'bottom', container: '#wrap', html: true });
        } else {
            element.popover({
                trigger: 'click',
                placement: 'bottom',
                container: '#wrap',
                content: $(element.attr('href')).html(),
                html: true,
            });
        }
    }
}
