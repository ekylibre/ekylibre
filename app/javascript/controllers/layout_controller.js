import { Controller } from '@hotwired/stimulus';
import autosize from 'autosize';
import { Tooltip } from 'bootstrap';
import { isVisible, on } from 'lib/dom';

// Global controller (on the layout body), set up on connect (former ui.js):
// first text input focused, tooltips, fieldsets with errors marked, textareas
// resized with their content, side menu scroll restored, time zone selected
// from the browser (data-auto-timezone), header shadow while the content is
// scrolled, titles of icon buttons and links from their hidden text,
// closable alerts
export default class extends Controller {
    connect() {
        const bindings = [
            ['mouseover', '.btn, a', (_event, button) => {
                if (button.getAttribute('title') != null) return;
                const text = [...button.querySelectorAll('.text')].find((element) => !isVisible(element));
                if (text) button.setAttribute('title', text.innerHTML.trim());
            }],
            ['mouseover', 'a i', (_event, icon) => {
                const link = icon.closest('a');
                if (link && link.getAttribute('title') == null) link.setAttribute('title', link.textContent.trim());
            }],
            // Scroll of the side menu kept across pages
            ['click', '.snippet-content > ul > li', () => {
                const inner = document.querySelector('.inner');
                try { localStorage.scrollTop = inner ? inner.scrollTop : 0; } catch (_error) { /* no storage */ }
            }],
            ['click', '.collapse', () => {
                try { localStorage.clear(); } catch (_error) { /* no storage */ }
            }],
            ['click', '[data-alert] a.close', (event, link) => {
                event.preventDefault();
                event.stopPropagation();
                const alert = link.closest('[data-alert]');
                alert.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).onfinish = () => alert.remove();
            }],
        ];
        const unbinds = bindings.map(([events, selector, handler]) => on(document, events, selector, handler));
        this.unbind = () => unbinds.forEach((unbind) => unbind());
        this.setUp();
    }

    disconnect() {
        this.unbind();
        const content = document.getElementById('content');
        if (content && this.onScroll) content.removeEventListener('scroll', this.onScroll);
    }

    setUp() {
        const input = [...document.querySelectorAll("input[type='text']")].find((element) => !element.classList.contains('flatpickr-input'));
        if (input) input.focus();
        try {
            const inner = document.querySelector('.inner');
            if (inner && localStorage.scrollTop) inner.scrollTop = localStorage.scrollTop;
        } catch (_error) { /* no storage */ }
        autosize(document.querySelectorAll('textarea'));
        document.querySelectorAll('.fieldset .fieldset-fields').forEach((fields) => {
            if (!fields.querySelector('.error')) return;
            let parent = fields.parentElement;
            while (parent) {
                if (parent.matches('.fieldset')) parent.classList.add('error');
                parent = parent.parentElement;
            }
        });
        document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((element) => Tooltip.getOrCreateInstance(element));
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        document.querySelectorAll('select[data-auto-timezone]').forEach((select) => { select.value = timeZone; });
        const content = document.getElementById('content');
        if (content) {
            this.onScroll = () => document.body.classList.toggle('content-scrolling', content.scrollTop !== 0);
            content.addEventListener('scroll', this.onScroll);
        }
    }
}
