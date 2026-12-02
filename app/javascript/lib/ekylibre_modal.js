// Bootstrap modal wrapper (former backend/modal.js), exposed as
// ekylibre.modal for the scripts and the plugins (its getters return DOM
// elements):
//   const modal = new ekylibre.modal('#my-modal'); modal.setContent(html); modal.show();
import { Modal as BootstrapModal } from 'bootstrap';
import { elements } from 'lib/dom';

const elementOf = (target) => (typeof target === 'string' ? document.querySelector(target) : elements(target)[0]);

// Shows or hides the Bootstrap modal of an element or a selector
export function showModal(target) {
    const element = elementOf(target);
    if (element) BootstrapModal.getOrCreateInstance(element).show();
}

export function hideModal(target) {
    const element = elementOf(target);
    if (element) BootstrapModal.getOrCreateInstance(element).hide();
}

export class Modal {
    constructor(selector) {
        this.selector = selector;
        this.modal = elementOf(selector);
    }

    part(name) {
        return this.modal ? this.modal.querySelector(`.${name}`) : null;
    }

    resetModal() {
        const header = this.getHeader();
        if (header) [...header.children].filter((child) => !child.matches('.close')).forEach((child) => child.remove());
        if (this.getBody()) this.getBody().replaceChildren();
        if (this.getFooter()) this.getFooter().replaceChildren();
    }

    removeModalContent() {
        if (this.getContent()) this.getContent().replaceChildren();
    }

    getElement() {
        return this.modal;
    }

    getContent() {
        return this.part('modal-content');
    }

    // Appends HTML (or an element) to the content of the modal
    appendContent(content) {
        const element = this.getContent();
        if (!element) return;
        if (content instanceof Node) element.append(content); else element.insertAdjacentHTML('beforeend', content);
    }

    setContent(content) {
        return Promise.resolve(content).then((html) => {
            const element = this.getContent();
            if (element) element.innerHTML = html;
            return element;
        });
    }

    getHeader() {
        return this.part('modal-header');
    }

    getBody() {
        return this.part('modal-body');
    }

    getFooter() {
        return this.part('modal-footer');
    }

    show() {
        showModal(this.modal);
        return this.modal;
    }

    hide() {
        hideModal(this.modal);
        return this.modal;
    }

    close() {
        this.hide();
        return this.setContent('');
    }

    // Opens a modal with the given content, resolves to the modal
    static open(selector, content) {
        const modal = new Modal(selector);
        return modal.setContent(content)
            .then(() => modal.show())
            .then(() => modal)
            .catch((error) => Promise.reject({ modal, error }));
    }
}
