import { Controller } from '@hotwired/stimulus';

// Guided tour described by the data-tour attribute of the page body (see
// Backend::BaseHelper#tour): each step is shown next to its element with
// the markup of the former Shepherd theme (tour.scss); finishing or
// cancelling the tour is saved to its URL (former tour.js with Shepherd)
const ATTACHMENT = {
    'top right': 'bottom left',
    'top left': 'bottom right',
    'top center': 'bottom center',
    'middle right': 'middle left',
    'middle left': 'middle right',
    'middle center': 'middle center',
    'bottom left': 'top right',
    'bottom right': 'top left',
    'bottom center': 'top center',
    top: 'bottom center',
    left: 'middle right',
    right: 'middle left',
    bottom: 'top center',
    center: 'middle center',
    middle: 'middle center',
};
const VERTICAL = { top: 0, middle: 0.5, bottom: 1 };
const HORIZONTAL = { left: 0, center: 0.5, right: 1 };

// Target point of the single word attachments
const TARGET = { top: 'top center', bottom: 'bottom center', left: 'middle left', right: 'middle right', center: 'middle center', middle: 'middle center' };

export default class extends Controller {
    connect() {
        this.options = JSON.parse(this.element.dataset.tour);
        this.index = -1;
        this.reposition = () => this.position();
        window.addEventListener('resize', this.reposition);
        this.next();
    }

    disconnect() {
        window.removeEventListener('resize', this.reposition);
        this.hide();
    }

    get step() {
        return this.options.steps[this.index];
    }

    next() {
        this.hide();
        this.index += 1;
        if (!this.step) {
            this.finish();
            return;
        }
        this.show();
    }

    finish() {
        document.body.classList.remove('shepherd-active');
        window.jQuery.ajax({ url: this.options.url, method: 'POST' });
    }

    show() {
        const { defaults } = this.options;
        const step = { ...defaults, ...this.step };
        this.target = document.querySelector(step.attachTo.element);
        if (!this.target) {
            this.next();
            return;
        }
        const box = document.createElement('div');
        box.className = `shepherd-element shepherd-step shepherd-open ${step.classes || ''}`;
        box.dataset.id = step.id;
        const content = document.createElement('div');
        content.className = 'shepherd-content';
        const header = document.createElement('header');
        if (step.title) {
            const title = document.createElement('h3');
            title.className = 'shepherd-title';
            title.innerHTML = step.title;
            header.append(title);
            box.classList.add('shepherd-has-title');
        }
        if (step.showCancelLink) {
            const cancel = document.createElement('a');
            cancel.href = '#';
            cancel.className = 'shepherd-cancel-link';
            cancel.textContent = '✕';
            cancel.addEventListener('click', (event) => {
                event.preventDefault();
                this.hide();
                this.finish();
            });
            header.append(cancel);
            box.classList.add('shepherd-has-cancel-link');
        }
        content.append(header);
        if (step.text != null) {
            const text = document.createElement('div');
            text.className = 'shepherd-text';
            [].concat(step.text).forEach((paragraph) => { text.innerHTML += `<p>${paragraph}</p>`; });
            content.append(text);
        }
        if (step.buttons) {
            const footer = document.createElement('footer');
            const buttons = document.createElement('ul');
            buttons.className = 'shepherd-buttons';
            step.buttons.forEach((config) => {
                const item = document.createElement('li');
                const button = document.createElement('a');
                button.className = `shepherd-button ${config.classes || ''}`;
                button.innerHTML = config.text;
                button.addEventListener('click', () => this.next());
                item.append(button);
                buttons.append(item);
            });
            footer.append(buttons);
            content.append(footer);
        }
        box.append(content);
        document.body.append(box);
        document.body.classList.add('shepherd-active');
        this.target.classList.add('shepherd-target', 'shepherd-enabled');
        this.box = box;
        this.on = step.attachTo.on;
        this.position();
    }

    // Puts the attachment point of the box on the one of its target
    position() {
        if (!this.box) return;
        const [targetVertical, targetHorizontal] = (TARGET[this.on] || this.on).split(' ');
        const [boxVertical, boxHorizontal] = (ATTACHMENT[this.on] || 'middle left').split(' ');
        ['top', 'middle', 'bottom'].forEach((side) => {
            this.box.classList.toggle(`shepherd-element-attached-${side}`, side === boxVertical);
            this.box.classList.toggle(`shepherd-target-attached-${side}`, side === targetVertical);
        });
        ['left', 'center', 'right'].forEach((side) => {
            this.box.classList.toggle(`shepherd-element-attached-${side}`, side === boxHorizontal);
            this.box.classList.toggle(`shepherd-target-attached-${side}`, side === targetHorizontal);
        });
        const target = this.target.getBoundingClientRect();
        const { offsetWidth: width, offsetHeight: height } = this.box;
        const x = target.left + target.width * HORIZONTAL[targetHorizontal] - width * HORIZONTAL[boxHorizontal];
        const y = target.top + target.height * VERTICAL[targetVertical] - height * VERTICAL[boxVertical];
        this.box.style.left = `${Math.max(0, x + window.scrollX)}px`;
        this.box.style.top = `${Math.max(0, y + window.scrollY)}px`;
    }

    hide() {
        if (this.box) this.box.remove();
        if (this.target) this.target.classList.remove('shepherd-target', 'shepherd-enabled');
        this.box = null;
        this.target = null;
    }
}
