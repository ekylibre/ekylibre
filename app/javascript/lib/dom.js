// Small DOM helpers replacing jQuery
//
//   dispatch(target, 'change')                 // bubbling event
//   dispatch(target, 'iceberg:validated', { item })  // detail
//   on(element, 'click', 'a.remove', (event, link) => …) // delegation, returns off()
//
// Targets can be an element, window, document, a NodeList, an array or a
// selector.
const NATIVE = { click: MouseEvent, input: Event, change: Event, submit: SubmitEvent, resize: Event, scroll: Event };

export function elements(target) {
    if (!target) return [];
    if (target === window || target === document || target instanceof Element) return [target];
    if (typeof target === 'string') return [...document.querySelectorAll(target)];
    return [...target];
}

export function dispatch(target, name, detail) {
    let result = true;
    elements(target).forEach((element) => {
        if (name === 'click' && detail === undefined && typeof element.click === 'function') {
            element.click();
            return;
        }
        const options = { bubbles: name !== 'resize', cancelable: true };
        const event = detail === undefined && NATIVE[name] ? new Event(name, options) : new CustomEvent(name, { ...options, detail });
        if (!element.dispatchEvent(event)) result = false;
    });
    return result;
}

// Detail of a custom event (the detail of a mouse event is a click count)
export function detailOf(event) {
    return typeof event.detail === 'number' ? undefined : event.detail ?? undefined;
}

// Binds the events (space separated) on the element, delegated to the
// selector if given: the handler gets the event and the matched element.
// Returns a function unbinding them.
export function on(element, events, selectorOrHandler, maybeHandler) {
    const selector = typeof selectorOrHandler === 'string' ? selectorOrHandler : null;
    const handler = selector ? maybeHandler : selectorOrHandler;
    const listener = (event) => {
        if (!selector) {
            handler(event, element);
            return;
        }
        const origin = event.target instanceof Element ? event.target : null;
        const matched = origin && origin.closest(selector);
        if (matched && (element === document || element === window || element.contains(matched))) handler(event, matched);
    };
    const names = events.split(/\s+/).filter(Boolean);
    names.forEach((name) => element.addEventListener(name, listener));
    return () => names.forEach((name) => element.removeEventListener(name, listener));
}

// Visibility (jQuery :visible, show, hide, toggle, slideDown, slideUp)
const displays = new WeakMap();

export function isVisible(element) {
    return !!element && !!(element.offsetWidth || element.offsetHeight || element.getClientRects().length);
}

export function hide(target) {
    elements(target).forEach((element) => {
        const display = getComputedStyle(element).display;
        if (display !== 'none') displays.set(element, element.style.display && element.style.display !== 'none' ? element.style.display : display);
        element.style.display = 'none';
    });
    return target;
}

// Default display of the elements of a tag (block for div, inline for span…)
const defaultDisplays = {};
function defaultDisplay(tagName) {
    if (!defaultDisplays[tagName]) {
        const probe = document.createElement(tagName);
        document.body.append(probe);
        defaultDisplays[tagName] = getComputedStyle(probe).display;
        probe.remove();
        if (defaultDisplays[tagName] === 'none') defaultDisplays[tagName] = 'block';
    }
    return defaultDisplays[tagName];
}

export function show(target) {
    elements(target).forEach((element) => {
        element.style.display = displays.get(element) || '';
        if (getComputedStyle(element).display === 'none') element.style.display = defaultDisplay(element.tagName);
    });
    return target;
}

export function toggle(target, visible) {
    elements(target).forEach((element) => {
        const shown = visible === undefined ? getComputedStyle(element).display === 'none' : visible;
        if (shown) show(element); else hide(element);
    });
    return target;
}

const DURATIONS = { fast: 200, slow: 600 };
const durationOf = (duration) => (typeof duration === 'number' ? duration : DURATIONS[duration] || 400);

function slide(element, opening, duration, complete) {
    if (opening) show(element);
    const height = `${element.scrollHeight}px`;
    const frames = [{ height: '0px', overflow: 'hidden' }, { height, overflow: 'hidden' }];
    const animation = element.animate(opening ? frames : frames.reverse(), { duration: durationOf(duration), easing: 'ease' });
    animation.onfinish = () => {
        if (!opening) hide(element);
        if (complete) complete.call(element);
    };
}

export function slideDown(target, duration, complete) {
    elements(target).forEach((element) => {
        if (getComputedStyle(element).display === 'none') slide(element, true, duration, complete);
        else if (complete) complete.call(element);
    });
    return target;
}

export function slideUp(target, duration, complete) {
    elements(target).forEach((element) => {
        if (getComputedStyle(element).display !== 'none') slide(element, false, duration, complete);
        else if (complete) complete.call(element);
    });
    return target;
}

export function slideToggle(target, duration, complete) {
    elements(target).forEach((element) => {
        slide(element, getComputedStyle(element).display === 'none', duration, complete);
    });
    return target;
}

// Value of a data attribute converted like jQuery data(): booleans, null,
// numbers and JSON; key in camelCase or dashed
export function data(element, key) {
    if (!element) return undefined;
    const name = key.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase());
    const value = element.dataset[name];
    if (value === undefined) return undefined;
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (value === 'null') return null;
    if (value !== '' && String(Number(value)) === value) return Number(value);
    if (/^(?:\{[\w\W]*\}|\[[\w\W]*\])$/.test(value)) {
        try { return JSON.parse(value); } catch (_error) { return value; }
    }
    return value;
}

// Replaces the content of the element with the HTML, running its scripts
// (like jQuery html() did)
export function setHTML(target, html) {
    elements(target).forEach((element) => {
        element.innerHTML = html;
        element.querySelectorAll('script').forEach((script) => {
            const copy = document.createElement('script');
            [...script.attributes].forEach((attribute) => copy.setAttribute(attribute.name, attribute.value));
            copy.textContent = script.textContent;
            script.replaceWith(copy);
        });
    });
    return target;
}

// Content box sizes (jQuery width() and height())
export function width(element) {
    if (!element) return 0;
    if (element === window) return document.documentElement.clientWidth;
    const style = getComputedStyle(element);
    return element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}

export function height(element) {
    if (!element) return 0;
    if (element === window) return document.documentElement.clientHeight;
    const style = getComputedStyle(element);
    return element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
}

// Elements of an HTML string
export function parseElements(html) {
    if (html instanceof Element) return [html];
    const template = document.createElement('template');
    template.innerHTML = String(html || '').trim();
    return [...template.content.children];
}

// Elements matching a selector given by the markup (data attributes), which
// can use the jQuery :visible and :hidden pseudo-classes
const PSEUDOS = /:(visible|hidden)(?![\w-])/g;
const HAS_PSEUDO = new RegExp(PSEUDOS.source);

export function cssSelector(selector) {
    return String(selector).replace(PSEUDOS, '');
}

// Document order of two elements, for Array#sort
const byDocumentOrder = (a, b) => {
    if (a === b) return 0;
    // eslint-disable-next-line no-bitwise
    return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
};

export function query(selector, root = document) {
    if (!selector) return [];
    const text = String(selector);
    // Native selector (already in document order) without the pseudo-classes
    if (!HAS_PSEUDO.test(text)) return [...root.querySelectorAll(text)];
    const parts = text.split(',').map((part) => part.trim()).filter(Boolean);
    const found = new Set();
    parts.forEach((part) => {
        const pseudos = [...part.matchAll(PSEUDOS)].map((match) => match[1]);
        let matches = [...root.querySelectorAll(cssSelector(part))];
        if (pseudos.includes('visible')) matches = matches.filter(isVisible);
        if (pseudos.includes('hidden')) matches = matches.filter((element) => !isVisible(element));
        matches.forEach((element) => found.add(element));
    });
    // A single part is already in document order
    return parts.length === 1 ? [...found] : [...found].sort(byDocumentOrder);
}

// Deep merge of plain objects and arrays into the target (jQuery
// $.extend(true, target, …sources))
const isPlainObject = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

export function extend(target, ...sources) {
    sources.forEach((source) => {
        if (source == null) return;
        Object.keys(source).forEach((key) => {
            const value = source[key];
            if (value === target || value === undefined) return;
            if (Array.isArray(value)) {
                target[key] = extend(Array.isArray(target[key]) ? target[key] : [], value);
            } else if (isPlainObject(value)) {
                target[key] = extend(isPlainObject(target[key]) ? target[key] : {}, value);
            } else {
                target[key] = value;
            }
        });
    });
    return target;
}

// Form-encoded parameters of an object like jQuery $.param: arrays of values
// as name[]=, objects as name[key]=, arrays of objects as name[index][key]=
export function toParams(object, params = new URLSearchParams(), prefix = null) {
    Object.entries(object || {}).forEach(([key, value]) => {
        const name = prefix ? `${prefix}[${key}]` : key;
        if (value === undefined) return;
        if (Array.isArray(value)) {
            value.forEach((item, index) => {
                if (item !== null && typeof item === 'object') toParams(item, params, `${name}[${index}]`);
                else params.append(`${name}[]`, item ?? '');
            });
        } else if (value !== null && typeof value === 'object') {
            toParams(value, params, name);
        } else {
            params.append(name, value ?? '');
        }
    });
    return params;
}

// Fields of the form (jQuery serialize(): no files, no buttons)
export function serializeForm(target) {
    const form = elements(target)[0];
    const params = new URLSearchParams();
    if (!form) return params;
    new FormData(form).forEach((value, name) => {
        if (!(value instanceof File)) params.append(name, value);
    });
    return params;
}
