// Custom Turbo Stream actions of the application views
import { Turbo } from '@hotwired/turbo-rails';

const { StreamActions } = Turbo;

// Shows the Bootstrap modal of the target
StreamActions.show_modal = function showModal() {
    this.targetElements.forEach((element) => window.jQuery(element).modal('show'));
};

// Triggers the event (event attribute) on the targets, with jQuery for the
// legacy handlers
StreamActions.trigger = function trigger() {
    const event = this.getAttribute('event');
    this.targetElements.forEach((element) => window.jQuery(element).trigger(event));
};
