// Events triggered with jQuery (`$(element).trigger('change')`, custom events
// like `selector:change`) do not reach native listeners, so they never run
// Stimulus actions. Controllers listening to events that the legacy scripts
// trigger bind them with jQuery instead:
//
//   connect() { this.unbind = onJQueryEvents(this.element, 'change', () => this.update()); }
//   disconnect() { this.unbind(); }
//
// Native events dispatched by the browser are received too.
let counter = 0;

export function onJQueryEvents(element, events, handler, selector = null) {
    const $ = window.jQuery;
    counter += 1;
    const namespace = `.stimulus${counter}`;
    const namespaced = events.split(/\s+/).filter(Boolean).map((event) => event + namespace).join(' ');
    const listener = function (event, ...args) {
        return handler.call(this, event, ...args);
    };
    if (selector) {
        $(element).on(namespaced, selector, listener);
    } else {
        $(element).on(namespaced, listener);
    }
    return () => $(element).off(namespace);
}
