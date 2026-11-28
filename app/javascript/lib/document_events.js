import { onJQueryEvents } from 'lib/jquery_events';

// Binds delegated handlers on the document with jQuery (they receive the
// events triggered by the legacy scripts and jquery_ujs) and returns a
// function unbinding them all:
//
//   connect() { this.unbind = onDocumentEvents([['click', 'a[data-remove]', (event) => …]]); }
//   disconnect() { this.unbind(); }
//
// Handlers get the matched element as event.currentTarget. Global controllers
// bind on the document (not on the body) to run after the handlers of
// jquery_ujs and Bootstrap, as the former scripts did.
export function onDocumentEvents(bindings) {
    const unbinds = bindings.map(([events, selector, handler]) => onJQueryEvents(document, events, handler, selector));
    return () => unbinds.forEach((unbind) => unbind());
}
