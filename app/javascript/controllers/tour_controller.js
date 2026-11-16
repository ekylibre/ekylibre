import { Controller } from '@hotwired/stimulus';

// Guided tour (Shepherd) described by the data-tour attribute of the page
// body; finishing or cancelling it is saved to its URL (former tour.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const { Shepherd } = window;
        const options = $(this.element).data('tour');
        const nextActions = (buttons) => {
            Object.values(buttons || {}).forEach((button) => {
                if (button.action === 'next') button.action = () => Shepherd.activeTour.next();
            });
        };
        const { defaults } = options;
        nextActions(defaults.buttons);
        const tour = new Shepherd.Tour({ defaults });
        options.steps.forEach((step) => {
            nextActions(step.buttons);
            tour.addStep(step.id, step);
        });
        const done = () => $.ajax({ url: options.url, method: 'POST' });
        tour.on('complete', done);
        tour.on('cancel', done);
        tour.start();
    }
}
