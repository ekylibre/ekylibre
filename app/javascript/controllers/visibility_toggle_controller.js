import { Controller } from '@hotwired/stimulus';
import { formScopedSelect } from 'lib/forms';
import { onJQueryEvents } from 'lib/jquery_events';

// Check boxes and radio buttons showing (data-show) or hiding (data-hide) the
// elements matching a selector in their form (former form/toggle.js). The
// selectors can use {{attribute}} placeholders replaced by the input
// attributes. Elements slide and trigger visibility:change when done.
export default class extends Controller {
    connect() {
        // change events may be triggered by legacy scripts with jQuery
        this.unbind = onJQueryEvents(this.element, 'change', () => this.update());
        this.update();
    }

    disconnect() {
        this.unbind();
    }

    update() {
        if (this.element.type === 'radio') {
            document.querySelectorAll("input[type='radio'][data-show], input[type='radio'][data-hide]").forEach((radio) => toggle(radio));
        } else {
            toggle(this.element);
        }
    }
}

const interpolatedData = ($element, name) => {
    const data = $element.data(name);
    if (data == null) return null;
    if (typeof data !== 'string') return data;
    return data.replace(/\{\{(\w+)\}\}/i, (str, attribute) => $element.attr(attribute));
};

const toggle = (input) => {
    const $ = window.jQuery;
    const checkable = $(input);
    const checked = $("input[type='radio'][data-show]:checked, input[type='radio'][data-hide]:checked").first();
    const masterShow = formScopedSelect(checked, interpolatedData(checked, 'show'));
    const masterHide = formScopedSelect(checked, interpolatedData(checked, 'hide'));
    let toShow = formScopedSelect(checkable, interpolatedData(checkable, 'show'));
    let toHide = formScopedSelect(checkable, interpolatedData(checkable, 'hide'));
    const slidingOptions = {
        complete() {
            $(this).trigger('visibility:change', this);
        },
    };
    if (checkable.prop('checked')) {
        toShow.filter(':not(:visible)').slideDown(slidingOptions);
        toHide.filter(':visible').slideUp(slidingOptions);
    } else {
        toShow = toShow.filter((_, element) => !$(element).is(masterShow));
        toHide = toHide.filter((_, element) => !$(element).is(masterHide));
        toShow.filter(':visible').slideUp(slidingOptions);
        toHide.filter(':not(:visible)').slideDown(slidingOptions);
    }
};
