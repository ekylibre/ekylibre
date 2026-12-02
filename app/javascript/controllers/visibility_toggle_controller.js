import { Controller } from '@hotwired/stimulus';
import { formScopedSelect } from 'lib/forms';
import { dispatch, isVisible, slideDown, slideUp } from 'lib/dom';

// Check boxes and radio buttons showing (data-show) or hiding (data-hide) the
// elements matching a selector in their form (former form/toggle.js). The
// selectors can use {{attribute}} placeholders replaced by the input
// attributes. Elements slide and dispatch visibility:change when done.
export default class extends Controller {
    connect() {
        this.update = this.update.bind(this);
        this.element.addEventListener('change', this.update);
        this.update();
    }

    disconnect() {
        this.element.removeEventListener('change', this.update);
    }

    update() {
        if (this.element.type === 'radio') {
            document.querySelectorAll("input[type='radio'][data-show], input[type='radio'][data-hide]").forEach((radio) => toggle(radio));
        } else {
            toggle(this.element);
        }
    }
}

const interpolatedData = (element, name) => {
    if (!element) return null;
    const data = element.dataset[name];
    if (data == null) return null;
    return data.replace(/\{\{(\w+)\}\}/i, (_string, attribute) => element.getAttribute(attribute));
};

function complete() {
    dispatch(this, 'visibility:change', { element: this });
}

const toggle = (input) => {
    const checked = document.querySelector("input[type='radio'][data-show]:checked, input[type='radio'][data-hide]:checked");
    const masterShow = formScopedSelect(checked, interpolatedData(checked, 'show'));
    const masterHide = formScopedSelect(checked, interpolatedData(checked, 'hide'));
    let toShow = formScopedSelect(input, interpolatedData(input, 'show'));
    let toHide = formScopedSelect(input, interpolatedData(input, 'hide'));
    if (input.checked) {
        slideDown(toShow.filter((element) => !isVisible(element)), undefined, complete);
        slideUp(toHide.filter(isVisible), undefined, complete);
    } else {
        toShow = toShow.filter((element) => !masterShow.includes(element));
        toHide = toHide.filter((element) => !masterHide.includes(element));
        slideUp(toShow.filter(isVisible), undefined, complete);
        slideDown(toHide.filter((element) => !isVisible(element)), undefined, complete);
    }
};
