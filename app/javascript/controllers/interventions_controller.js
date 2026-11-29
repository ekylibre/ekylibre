import { Controller } from '@hotwired/stimulus';
import { onPageLoad } from 'lib/page_load';
import { on as bind } from 'lib/dom';
import { refresh as refreshBehaviours, register as registerBehaviour } from 'services/behave';
import { install as installForm } from 'lib/interventions/form';
import { install as installParticipations } from 'lib/interventions/participations';
import { install as installPhyto } from 'lib/interventions/phyto';

// Behaviours of the intervention pages (form, list and taskboard, show
// page), set on these pages: working times, phytosanitary products and the
// computation of the form. Their handlers are delegated on the document
// (modals and lines are inserted and filled at once) and removed on
// disconnect: on(events, [selector], handler) calls the handler with the
// event and the matched element (also its this).
const behaviours = new Set();

export default class extends Controller {
    connect() {
        const unbinds = [];
        const context = {
            on: (events, selectorOrHandler, maybeHandler) => {
                const selector = typeof selectorOrHandler === 'string' ? selectorOrHandler : null;
                const handler = selector ? maybeHandler : selectorOrHandler;
                const listener = (event, element) => handler.call(element, event, element);
                const unbind = selector ? bind(document, events, selector, listener) : bind(document, events, listener);
                unbinds.push(unbind);
                return unbind;
            },
            onReady: (callback) => unbinds.push(onPageLoad(() => callback.call(document))),
            // Load behaviours are registered once (Behave is global), and
            // applied to the inserted elements
            behaveOnce: (selector, handler) => {
                if (behaviours.has(selector)) return;
                behaviours.add(selector);
                registerBehaviour(document, selector, handler);
            },
        };
        [installForm, installParticipations, installPhyto].forEach((install) => install(context));
        unbinds.push(bind(document, 'cocoon:after-insert ajax:complete', () => refreshBehaviours()));
        this.uninstall = () => unbinds.forEach((unbind) => unbind());
    }

    disconnect() {
        this.uninstall();
    }
}
