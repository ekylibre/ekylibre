import { Controller } from '@hotwired/stimulus';
import { Tooltip } from 'bootstrap';
import { onDocumentEvents } from 'lib/document_events';

// Global controller (on the layout body), set up on connect, before the
// legacy scripts hide collapsed fields (former ui.js): first text input focused, tooltips, fieldsets with errors marked,
// textareas resized with their content, side menu scroll restored, time zone selected from the browser
// (data-auto-timezone), header shadow while the content is scrolled, titles
// of icon buttons and links from their hidden text, closable alerts
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['mouseenter', '.btn, a', (event) => {
                const button = $(event.currentTarget);
                if (button.attr('title') == null) {
                    const text = button.find('.text:hidden').first();
                    if (text.length > 0) button.attr('title', $.trim(text.html()));
                }
                return true;
            }],
            ['mouseenter', 'a i', (event) => {
                const link = $(event.currentTarget).closest('a');
                if (link.attr('title') == null) link.attr('title', $.trim(link.text()));
                return true;
            }],
            // Scroll of the side menu kept across pages
            ['click', '.snippet-content > ul > li', () => {
                try { localStorage.scrollTop = $('.inner').scrollTop(); } catch (_error) { /* no storage */ }
            }],
            ['click', '.collapse', () => {
                try { localStorage.clear(); } catch (_error) { /* no storage */ }
            }],
            ['click', '[data-alert] a.close', (event) => {
                $(event.currentTarget).closest('[data-alert]').fadeOut(400, function remove() { $(this).remove(); });
                return false;
            }],
        ]);
        this.setUp();
    }

    disconnect() {
        this.unbind();
        window.jQuery('#content').off('.layout');
    }

    setUp() {
        const $ = window.jQuery;
        const input = [...document.querySelectorAll("input[type='text']")].find((element) => !element.classList.contains('flatpickr-input'));
        if (input) input.focus();
        try { $('.inner').animate({ scrollTop: localStorage.scrollTop }, 0); } catch (_error) { /* no storage */ }
        window.autosize($('textarea'));
        $('.fieldset .fieldset-fields').each((_index, fields) => {
            if ($(fields).find('.error').length > 0) $(fields).parents('.fieldset').addClass('error');
        });
        document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((element) => Tooltip.getOrCreateInstance(element));
        $('select[data-auto-timezone]').val(window.jstz.determine().name());
        $('#content').on('scroll.layout', (event) => {
            $(event.currentTarget).closest('body').toggleClass('content-scrolling', $(event.currentTarget).scrollTop() !== 0);
        });
    }
}
