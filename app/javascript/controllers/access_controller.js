import { Controller } from '@hotwired/stimulus';
import { elements } from 'lib/dom';

// Access rights of a role or user form (data-access): toggling a right also
// grants the rights it needs (data-need-accesses) and revokes the rights
// needing it (former accesses.js)
export function checkAccesses(targets) {
    elements(targets).forEach((element) => {
        if (element.classList.contains('active')) {
            element.querySelectorAll('input').forEach((input) => { input.checked = true; });
            if (element.dataset.needAccesses) {
                element.dataset.needAccesses.split(' ').forEach((access) => {
                    const needed = [...document.querySelectorAll(`*[data-access=${access}]`)];
                    needed.forEach((item) => item.classList.add('active'));
                    checkAccesses(needed);
                });
            }
        } else {
            element.querySelectorAll('input').forEach((input) => { input.checked = false; });
            if (element.dataset.access) {
                const needing = [...document.querySelectorAll(`*[data-need-accesses~=${element.dataset.access}]`)];
                needing.forEach((item) => item.classList.remove('active'));
                checkAccesses(needing);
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
