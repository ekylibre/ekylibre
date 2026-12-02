import { Controller } from '@hotwired/stimulus';
import { Turbo } from '@hotwired/turbo-rails';
import { cable as getCable } from 'lib/cable';

// Buttons enqueuing a job (link_to_async_action): disabled with a spinner
// while the job runs, the page is reloaded when it is over. The
// PerformJobButtonsChannel subscription is shared by the whole page
// (former channels/perform_job_buttons.js)
const buttonOf = (job) => document.querySelector(`[data-perform-job-button][data-job='${job}']`);

export default class extends Controller {
    connect() {
        const cable = getCable();
        if (cable.subscriptions.PerformJobButtonsChannel || cable.subscriptions.PerformJobButtonsChannelPending) return;
        cable.subscriptions.PerformJobButtonsChannelPending = true;
        cable.consumer.subscriptions.create('PerformJobButtonsChannel', {
            received(data) {
                const button = buttonOf(data.job);
                if (!button) return;
                if (data.status === 'enqueued') {
                    button.setAttribute('disabled', true);
                    button.querySelector('span.spinner').classList.add('active');
                } else if (data.status === 'over') {
                    Turbo.visit(window.location.href);
                    button.removeAttribute('disabled');
                    button.querySelector('span.spinner').classList.remove('active');
                }
            },
            connected() {
                cable.subscriptions.PerformJobButtonsChannel = this;
            },
        });
    }
}
