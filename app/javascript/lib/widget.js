// jQuery plugins for the selector, map editor, map marker and visualization
// widgets, without jQuery UI. defineWidget(name, prototype) creates
// $.fn[name] like the jQuery UI widget factory did for the subset these
// widgets use:
//
//   $(element).selector(options)          // creates (or updates the options)
//   $(element).selector('value', 12)      // calls a method, returns its value
//   $(element).selector('instance')       // the widget
//
// The prototype holds the default options, _create (and _destroy), and the
// methods; widgets get this.element (jQuery), this.options, _on(element,
// { 'event selector': 'method' }) and _trigger(type, event, data).
const KEY = (name) => `widget-${name}`;

// Widget of the element, if it is set up
export function widgetInstance(element, name) {
    return window.jQuery.data(window.jQuery(element)[0], KEY(name));
}

export function hasWidget(element, name) {
    return window.jQuery(element).length > 0 && widgetInstance(element, name) !== undefined;
}

export function defineWidget(name, prototype) {
    const $ = window.jQuery;
    const { options: defaults = {}, ...methods } = prototype;

    class Widget {
        constructor(element, options) {
            this.widgetName = name;
            this.element = $(element);
            this.options = $.extend(true, {}, defaults, options);
            this.bindings = $();
            $.data(element, KEY(name), this);
            if (this._create) this._create();
        }

        _on(element, handlers) {
            const target = $(element);
            this.bindings = this.bindings.add(target);
            Object.entries(handlers).forEach(([key, handler]) => {
                const [event, ...selector] = key.split(/\s+/);
                const callback = typeof handler === 'string' ? this[handler] : handler;
                const listener = (...args) => callback.apply(this, args);
                if (selector.length) {
                    target.on(`${event}.${name}`, selector.join(' '), listener);
                } else {
                    target.on(`${event}.${name}`, listener);
                }
            });
        }

        _trigger(type, event, data) {
            const triggered = $.Event(event);
            triggered.type = (name + type).toLowerCase();
            this.element.trigger(triggered, data);
            const callback = this.options[type];
            if (typeof callback === 'function') callback.call(this.element[0], triggered, data);
            return !triggered.isDefaultPrevented();
        }

        option(key, value) {
            if (key === undefined) return this.options;
            if (typeof key === 'string' && value === undefined) return this.options[key];
            $.extend(true, this.options, typeof key === 'string' ? { [key]: value } : key);
            return this;
        }

        instance() {
            return this;
        }

        destroy() {
            if (this._destroy) this._destroy();
            this.bindings.off(`.${name}`);
            $.removeData(this.element[0], KEY(name));
        }
    }
    Object.assign(Widget.prototype, methods);

    $.fn[name] = function plugin(method, ...args) {
        if (typeof method === 'string') {
            let result = this;
            this.each((_index, element) => {
                const instance = $.data(element, KEY(name));
                if (!instance) throw new Error(`cannot call methods on ${name} prior to initialization; attempted to call method '${method}'`);
                if (typeof instance[method] !== 'function' || method.charAt(0) === '_') throw new Error(`no such method '${method}' for ${name} widget instance`);
                const value = instance[method](...args);
                if (value !== instance && value !== undefined) {
                    result = value && value.jquery ? result.pushStack(value.get()) : value;
                    return false;
                }
                return true;
            });
            return result;
        }
        return this.each((_index, element) => {
            const instance = $.data(element, KEY(name));
            if (instance) {
                if (method) instance.option(method);
            } else {
                new Widget(element, method); // eslint-disable-line no-new
            }
        });
    };
    return Widget;
}
