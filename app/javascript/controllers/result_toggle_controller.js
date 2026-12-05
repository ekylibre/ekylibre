import { Controller } from '@hotwired/stimulus';

// Title of a search result (help search): shows or hides the content of the
// result (data-toggle="result")
export default class extends Controller {
    toggle(event) {
        event.preventDefault();
        const content = this.element.closest('.result')?.querySelector('.content');
        if (content) content.classList.toggle('collapsed');
    }
}
