// Runs the callback once on the next turbo:load (the former ready event of
// the legacy scripts): selectors and other widgets are set up by then, and
// the controllers of the page are connected. Returns a function cancelling it (for disconnect).
//
//   connect() { this.cancelSetUp = onPageLoad(() => this.setUp()); }
//   disconnect() { this.cancelSetUp(); }
export function onPageLoad(callback) {
    document.addEventListener('turbo:load', callback, { once: true });
    return () => document.removeEventListener('turbo:load', callback);
}
