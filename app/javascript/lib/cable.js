import { createConsumer } from '@rails/actioncable';

// Action Cable consumer shared by the channels of the page, with their
// subscriptions by name (former channels/index.js)
export function cable() {
    if (!window.cable) window.cable = { consumer: createConsumer(), subscriptions: {} };
    return window.cable;
}
