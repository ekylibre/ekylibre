// Bootstrap modal wrapper (former backend/modal.js), exposed as
// ekylibre.modal for the legacy scripts and the plugins:
//   const modal = new ekylibre.modal('#my-modal'); modal.setContent(html); modal.show();
export class Modal {
    constructor(selector) {
        const $ = window.jQuery;
        this.selector = selector;
        this.modal = $(selector);
        this.modalHeader = this.modal.find('.modal-header');
        this.modalBody = this.modal.find('.modal-body');
        this.modalFooter = this.modal.find('.modal-footer');
    }

    resetModal() {
        this.modalHeader.find('> *:not(".close")').remove();
        this.modalBody.empty();
        return this.modalFooter.empty();
    }

    removeModalContent() {
        return this.getModalContent().empty();
    }

    getModal() {
        console.warn('Modal#getModal is deprecated, use getElement instead');
        return this.getElement();
    }

    getElement() {
        return this.modal;
    }

    getModalContent() {
        console.warn('Modal#getModalContent is deprecated, use getContent instead');
        return this.getContent();
    }

    getContent() {
        return this.modal.find('.modal-content');
    }

    setContent(content) {
        return Promise.resolve(content).then((html) => this.getContent().html(html));
    }

    getHeader() {
        return this.modalHeader;
    }

    getBody() {
        return this.modalBody;
    }

    getFooter() {
        return this.modalFooter;
    }

    show() {
        return this.modal.modal('show');
    }

    hide() {
        return this.modal.modal('hide');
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
