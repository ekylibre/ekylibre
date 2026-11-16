import { Controller } from '@hotwired/stimulus';

// Access rights of a role or user form (data-access): toggling a right also
// grants the rights it needs (data-need-accesses) and revokes the rights
// needing it (former accesses.js)
export function checkAccesses(elements) {
    const $ = window.jQuery;
    $(elements).each(function () {
        const element = $(this);
        if (element.hasClass('active')) {
            element.find('input').prop('checked', true);
            if (element.data('need-accesses')) {
                element.data('need-accesses').split(' ').forEach((access) => {
                    checkAccesses($(`*[data-access=${access}]`).addClass('active'));
                });
            }
        } else {
            element.find('input').prop('checked', false);
            if (element.data('access')) {
                checkAccesses($(`*[data-need-accesses~=${element.data('access')}]`).removeClass('active'));
            }
        }
    });
}

export default class extends Controller {
    toggle(event) {
        event.preventDefault();
        event.stopPropagation();
        this.element.classList.toggle('active');
        checkAccesses(this.element);
    }
}
