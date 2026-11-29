// Widgets (selector of the former jQuery UI widget factory) of the map
// editor, map marker and visualization: defineWidget(name, prototype) creates
// the widget class, set up on an element with setUpWidget(element, name,
// options) and found with widgetFor(element, name).
//
// The prototype holds the default options, _create (and _destroy), and the
// methods; widgets get this.element (DOM), this.options, _on(element,
// { 'event selector': 'method' }) and _trigger(type, event, data), which
// dispatches the <name><type> event with the data in its detail.
import { dispatch, elements, extend, on } from 'lib/dom';

const classes = {};
const instances = {};

// Widget of the element, if it is set up
export function widgetFor(target, name) {
    const element = elements(target)[0];
    return element && instances[name] ? instances[name].get(element) : undefined;
}

export const widgetInstance = widgetFor;

export function hasWidget(target, name) {
    return widgetFor(target, name) !== undefined;
}

// Sets the widget up on the element (or updates its options)
export function setUpWidget(target, name, options) {
    const element = elements(target)[0];
    if (!element) return undefined;
    const instance = widgetFor(element, name);
    if (instance) {
        if (options) instance.option(options);
        return instance;
    }
    return new classes[name](element, options);
}

export function defineWidget(name, prototype) {
    const { options: defaults = {}, ...methods } = prototype;
    instances[name] = new WeakMap();

    class Widget {
        constructor(element, options) {
            this.widgetName = name;
            this.element = element;
            this.options = extend({}, defaults, options);
            this.unbinds = [];
            instances[name].set(element, this);
            if (this._create) this._create();
        }

        _on(target, handlers) {
            elements(target).forEach((element) => {
                Object.entries(handlers).forEach(([key, handler]) => {
                    const [event, ...selector] = key.split(/\s+/);
                    const callback = typeof handler === 'string' ? this[handler] : handler;
                    const listener = (domEvent, matched) => {
                        if (selector.length) Object.defineProperty(domEvent, 'delegateTarget', { value: matched, configurable: true });
                        return callback.call(this, domEvent, matched);
                    };
                    this.unbinds.push(selector.length ? on(element, event, selector.join(' '), listener) : on(element, event, listener));
                });
            });
        }

        _trigger(type, event, data) {
            const prevented = !dispatch(this.element, (name + type).toLowerCase(), data === undefined ? {} : data);
            const callback = this.options[type];
            if (typeof callback === 'function') callback.call(this.element, event, data);
            return !prevented;
        }

        option(key, value) {
            if (key === undefined) return this.options;
            if (typeof key === 'string' && value === undefined) return this.options[key];
            extend(this.options, typeof key === 'string' ? { [key]: value } : key);
            return this;
        }

        instance() {
            return this;
        }

        destroy() {
            if (this._destroy) this._destroy();
            this.unbinds.forEach((unbind) => unbind());
            instances[name].delete(this.element);
        }
    }
    Object.assign(Widget.prototype, methods);
    classes[name] = Widget;
    return Widget;
}
