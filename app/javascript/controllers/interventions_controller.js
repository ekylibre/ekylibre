import { Controller } from '@hotwired/stimulus';
import { onPageLoad } from 'lib/page_load';
import { register as registerBehaviour } from 'services/behave';
import { install as installForm } from 'lib/interventions/form';
import { install as installParticipations } from 'lib/interventions/participations';
import { install as installPhyto } from 'lib/interventions/phyto';

// Behaviours of intervention pages (forms, lists, taskboard, working times,
// phytosanitary products), on the whole page as modals and lines are inserted
// and filled at once. The former scripts are installed as they were, with
// their document handlers removed on disconnect.
let counter = 0;
const behaviours = new Set();

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        counter += 1;
        const namespace = `.interventions${counter}`;
        const cancels = [];
        const context = {
            E: window.ekylibre,
            $,
            on: (events, ...args) => {
                const namespaced = events.split(/\s+/).filter(Boolean).map((event) => event + namespace).join(' ');
                return $(document).on(namespaced, ...args);
            },
            onReady: (callback) => cancels.push(onPageLoad(() => callback.call(document))),
            // Load behaviours are registered once (Behave is global)
            behaveOnce: (_events, selector, handler) => {
                if (behaviours.has(selector)) return;
                behaviours.add(selector);
                registerBehaviour(document, selector, handler);
            },
        };
        [installForm, installParticipations, installPhyto].forEach((install) => install(context));
        this.uninstall = () => {
            $(document).off(namespace);
            cancels.forEach((cancel) => cancel());
        };
    }

    disconnect() {
        this.uninstall();
    }
}
