// Modals built on the fly (DynamicModal of the plugins, ajax dialogs of
// lib/dialog): a Bootstrap modal removed from the page once hidden.
//   const modal = new Modal(title, html, { size: 'lg' }); modal.open();
import { Modal as BootstrapModal } from 'bootstrap';
import { refresh as behaveRefresh } from 'services/behave';
import { selectorFor } from 'lib/selector';
import { on as bind } from 'lib/dom';
import http from 'lib/http';

let idSequence = 0;

function template(id, size) {
    const element = document.createElement('div');
    element.className = 'modal fade';
    element.id = id;
    element.setAttribute('role', 'dialog');
    element.setAttribute('tabindex', '-1');
    element.innerHTML = `<div class="modal-dialog modal-dialog-centered${size === 'default' ? '' : ` modal-${size}`}">
    <div class="modal-content">
        <div class="modal-header modal-header-generic">
            <button type="button" class="close" data-bs-dismiss="modal"><span><i class="icon icon-destroy"></i></span></button>
            <b class="modal-title"></b>
        </div>
        <div class="modal-body" style="max-height: 80vh; overflow: auto"></div>
    </div>
</div>`;
    return element;
}

class Modal {
    constructor(title, content, options = {}) {
        this.title = title;
        this.content = content;
        this.options = { size: 'default', ...options };
    }

    getBodyElement() {
        return this.bodyElement;
    }

    setTitle(title) {
        this.titleElement.textContent = title;
    }

    setBodyString(content) {
        this.bodyElement.innerHTML = content;
        behaveRefresh(); // Load behaviours of the plugins (window.Behave)
    }

    setBody(content) {
        if (content instanceof Element) {
            this.bodyElement.replaceChildren(content);
            behaveRefresh();
        } else {
            this.setBodyString(content);
        }
    }

    open() {
        this.element = template(`modal-${idSequence++}`, this.options.size);
        this.titleElement = this.element.querySelector('.modal-title');
        this.bodyElement = this.element.querySelector('.modal-body');
        document.body.append(this.element);
        this.bootstrap = new BootstrapModal(this.element);
        this.element.addEventListener('hidden.bs.modal', () => {
            this.bootstrap.dispose();
            this.element.remove();
        });
        this.titleElement.textContent = this.title;
        this.setBody(this.content);
        // The form actions stay below an opened selector menu
        const actions = () => this.bodyElement.querySelector('.form-actions');
        this.on('selector:menu-opened', 'input', (event) => {
            const selector = selectorFor(event.target);
            if (actions() && selector) actions().style.marginTop = `${selector.dropDownMenu.clientHeight}px`;
        });
        this.on('selector:menu-closed', 'input', () => {
            if (actions()) actions().style.marginTop = '';
        });
        this.show();
    }

    // Delegated handler (called with the event) on the elements of the modal
    on(eventName, selector, callback) {
        return bind(this.element, eventName, selector, (event) => callback(event));
    }

    show() {
        this.bootstrap.show();
    }

    hide() {
        this.bootstrap.hide();
    }

    // Hides the modal, which is then removed
    close() {
        this.hide();
    }
}

function open(title, body) {
    const modal = new Modal(title, body);
    modal.open();
    return modal;
}

function openRemote(url, options = {}) {
    return http.get(url, options.requestConfig).then((response) => {
        const modal = new Modal(options.title || '', response.data, options);
        modal.open();
        return { modal, responseText: response.data };
    });
}

function openFromElementDataAttributes(element) {
    return open(element.getAttribute('data-modal-title') || '', element.getAttribute('data-modal-body') || '');
}

export { Modal, open, openFromElementDataAttributes, openRemote };
