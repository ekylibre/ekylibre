// Custom Turbo Stream actions of the application views
import { Turbo } from '@hotwired/turbo-rails';
import { showModal } from 'lib/ekylibre_modal';
import { dispatch } from 'lib/dom';

const { StreamActions } = Turbo;

// Shows the Bootstrap modal of the target
StreamActions.show_modal = function showModalAction() {
    this.targetElements.forEach((element) => showModal(element));
};

// Dispatches the event (event attribute) on the targets
StreamActions.trigger = function trigger() {
    const event = this.getAttribute('event');
    this.targetElements.forEach((element) => dispatch(element, event));
};
