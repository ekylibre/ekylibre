// Rails unobtrusive behaviours used by the views (replaces jquery_ujs and
// remotipart), installed once by lib/legacy_setup:
// - data-confirm on links, buttons and forms (the confirm event can cancel
//   it, confirm:complete follows with the answer in event.detail)
// - data-method links, submitted with a hidden form (_method, CSRF token)
// - data-remote links, buttons, fields (data-url) and forms (multipart
//   ones included) sent with fetch (lib/http conventions: XHR, CSRF token,
//   Turbo Stream rendering, X-Xhr-Redirect); they dispatch the bubbling
//   events ajax:before (cancelable), ajax:beforeSend (cancelable),
//   ajax:send, ajax:success (detail: [data, statusText, xhr]), ajax:error
//   (detail: [xhr, statusText, error]) and ajax:complete (detail: [xhr,
//   statusText]), xhr being { status, responseText, getResponseHeader() }.
//   JavaScript responses are never evaluated.
// - data-disable-with and data-disable on the submitters of forms (and on
//   remote buttons): disabled once the form is sent (label replaced with the
//   data-disable-with text), enabled again when a remote request completes
//   or when the page is shown again from the history cache.
import { TURBO_STREAM, handleResponse, isSameOrigin } from 'lib/http';

const LINKS = 'a[data-confirm], a[data-method], a[data-remote]:not([disabled])';
const BUTTONS = 'button[data-remote]:not([form]):not(form button), button[data-confirm]:not([form]):not(form button)';
const FIELDS = 'select[data-remote], input[data-remote], textarea[data-remote]';
const FORMS = 'form:not([data-turbo=true])';
const SUBMITTERS = 'input[type=submit], input[type=image], button[type=submit], button:not([type])';

const meta = (name) => {
    const element = document.querySelector(`meta[name=${name}]`);
    return element ? element.content : undefined;
};

const elementOf = (target) => target;

function isRemote(element) {
    return element.hasAttribute('data-remote') && element.dataset.remote !== 'false';
}

// Dispatches the event and tells if it was not cancelled
export function fire(element, name, detail) {
    return element.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: true, detail }));
}

function allowAction(element) {
    const message = element.dataset.confirm;
    if (!message) return true;
    if (!fire(element, 'confirm')) return false;
    // eslint-disable-next-line no-alert
    const answer = window.confirm(message);
    return fire(element, 'confirm:complete', [answer]) && answer;
}

function stopEverything(event) {
    fire(event.target, 'ujs:everythingStopped');
    event.preventDefault();
    event.stopImmediatePropagation();
}

function handleMethod(link) {
    const href = link.getAttribute('href');
    const form = document.createElement('form');
    form.method = 'post';
    form.action = href;
    form.style.display = 'none';
    const field = (name, value) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.append(input);
    };
    field('_method', link.dataset.method);
    if (meta('csrf-param') && meta('csrf-token') && isSameOrigin(href)) field(meta('csrf-param'), meta('csrf-token'));
    if (link.target) form.target = link.target;
    document.body.append(form);
    form.submit();
}

const submitters = new WeakMap();

const DISABLEABLE = '[data-disable-with], [data-disable]';

function disableElement(element) {
    if (element.dataset.ujsDisabled) return;
    element.dataset.ujsDisabled = 'true';
    const text = element.dataset.disableWith;
    if (text !== undefined) {
        const isInput = element instanceof HTMLInputElement;
        element.dataset.ujsEnableWith = isInput ? element.value : element.innerHTML;
        if (isInput) element.value = text; else element.textContent = text;
    }
    element.disabled = true;
}

function enableElement(element) {
    if (!element.dataset.ujsDisabled) return;
    const original = element.dataset.ujsEnableWith;
    if (original !== undefined) {
        if (element instanceof HTMLInputElement) element.value = original; else element.innerHTML = original;
        delete element.dataset.ujsEnableWith;
    }
    delete element.dataset.ujsDisabled;
    element.disabled = false;
}

// Disableable elements of a sent element (submitters of a form or itself)
function disableablesOf(element) {
    if (element instanceof HTMLFormElement) {
        const inside = Array.from(element.querySelectorAll(DISABLEABLE));
        const outside = element.id ? Array.from(document.querySelectorAll(`[form="${CSS.escape(element.id)}"]`)).filter((e) => e.matches(DISABLEABLE)) : [];
        return inside.concat(outside).filter((e) => e.matches(SUBMITTERS));
    }
    return element.matches(DISABLEABLE) ? [element] : [];
}

function disableAll(element) {
    disableablesOf(element).forEach(disableElement);
}

function enableAll(element) {
    disableablesOf(element).forEach(enableElement);
}

function appendParams(params, extra) {
    if (!extra) return params;
    new URLSearchParams(extra).forEach((value, key) => params.append(key, value));
    return params;
}

function requestOf(element) {
    if (element instanceof HTMLFormElement) {
        const button = submitters.get(element);
        submitters.delete(element);
        const method = ((button && button.getAttribute('formmethod')) || element.getAttribute('method') || 'GET').toUpperCase();
        const url = (button && button.getAttribute('formaction')) || element.getAttribute('action') || window.location.href;
        const data = new FormData(element);
        if (button && button.name) data.append(button.name, button.value);
        if (method === 'GET') return { method, url: withParams(url, new URLSearchParams(data)) };
        return { method, url, body: data };
    }
    if (element.matches(FIELDS) || element.matches(BUTTONS)) {
        const params = new URLSearchParams();
        if (element.name) params.append(element.name, element.value);
        appendParams(params, element.dataset.params);
        const method = (element.dataset.method || 'GET').toUpperCase();
        const url = element.dataset.url || window.location.href;
        return method === 'GET' ? { method, url: withParams(url, params) } : { method, url, body: params };
    }
    const method = (element.dataset.method || 'GET').toUpperCase();
    const url = element.getAttribute('href');
    const params = appendParams(new URLSearchParams(), element.dataset.params);
    return method === 'GET' ? { method, url: withParams(url, params) } : { method, url, body: params };
}

function withParams(url, params) {
    const query = params.toString();
    if (!query) return url;
    return `${url}${url.includes('?') ? '&' : '?'}${query}`;
}

const ACCEPTS = {
    json: 'application/json, text/javascript, */*; q=0.01',
    html: 'text/html, */*; q=0.01',
    text: 'text/plain, */*; q=0.01',
    xml: 'application/xml, text/xml, */*; q=0.01',
};

// Sends the remote element with fetch
export async function handleRemote(target) {
    const element = elementOf(target);
    if (!fire(element, 'ajax:before')) return false;
    // Form data is read before the submitters are disabled
    const { method, url, body } = requestOf(element);
    const dataType = element.dataset.type;
    const headers = { Accept: ACCEPTS[dataType] || `${TURBO_STREAM}, text/html;q=0.9, */*;q=0.5` };
    const sameOrigin = isSameOrigin(url);
    if (sameOrigin) {
        headers['X-Requested-With'] = 'XMLHttpRequest';
        if (method !== 'GET' && meta('csrf-token')) headers['X-CSRF-Token'] = meta('csrf-token');
    }
    // Handlers of ajax:beforeSend can change the URL of the settings
    const settings = { method, url, headers, body };
    const pending = { status: 0, responseText: '', getResponseHeader: () => null };
    if (!fire(element, 'ajax:beforeSend', [pending, settings])) return false;
    disableAll(element);
    fire(element, 'ajax:send', [pending]);
    let response;
    try {
        response = await fetch(settings.url, { method, headers, body, credentials: 'same-origin' });
    } catch (error) {
        enableAll(element);
        fire(element, 'ajax:error', [pending, 'error', error]);
        fire(element, 'ajax:complete', [pending, 'error']);
        return false;
    }
    const text = await response.text();
    const xhr = { status: response.status, responseText: text, getResponseHeader: (name) => response.headers.get(name) };
    enableAll(element);
    if (sameOrigin) handleResponse(response, text);
    if (response.ok) {
        let data = text;
        if ((response.headers.get('content-type') || '').includes('json')) {
            try { data = JSON.parse(text); } catch (_error) { /* not JSON */ }
        }
        fire(element, 'ajax:success', [data, 'success', xhr]);
        fire(element, 'ajax:complete', [xhr, 'success']);
    } else {
        fire(element, 'ajax:error', [xhr, 'error', response.statusText]);
        fire(element, 'ajax:complete', [xhr, 'error']);
    }
    return true;
}

// Detail of a ujs event
export function eventDetail(event) {
    return event.detail || [];
}

const closest = (event, selector) => (event.target instanceof Element ? event.target.closest(selector) : null);

function onClick(event) {
    const link = closest(event, LINKS);
    if (link) {
        if (!allowAction(link)) {
            stopEverything(event);
            return;
        }
        const method = link.dataset.method;
        if (isRemote(link)) {
            if ((event.metaKey || event.ctrlKey) && (!method || method.toUpperCase() === 'GET') && !link.dataset.params) return;
            event.preventDefault();
            handleRemote(link);
        } else if (method) {
            event.preventDefault();
            handleMethod(link);
        }
        return;
    }
    const button = closest(event, BUTTONS);
    if (button) {
        if (!allowAction(button) || !isRemote(button)) {
            stopEverything(event);
            return;
        }
        event.preventDefault();
        handleRemote(button);
        return;
    }
    const submitter = closest(event, SUBMITTERS);
    if (submitter && (submitter.form)) {
        if (!allowAction(submitter)) {
            stopEverything(event);
            return;
        }
        if (submitter.form.matches(FORMS)) submitters.set(submitter.form, submitter);
    }
}

function onChange(event) {
    const field = closest(event, FIELDS);
    if (!field) return;
    if (!allowAction(field) || !isRemote(field)) {
        stopEverything(event);
        return;
    }
    handleRemote(field);
}

function onSubmit(event) {
    const form = event.target;
    // Submissions already handled (dialogs, map importer…) are left alone
    if (event.defaultPrevented) return;
    if (!(form instanceof HTMLFormElement) || !form.matches(FORMS)) return;
    if (!allowAction(form)) {
        stopEverything(event);
        return;
    }
    if (isRemote(form)) {
        event.preventDefault();
        if (event.submitter && !submitters.has(form)) submitters.set(form, event.submitter);
        handleRemote(form);
        return;
    }
    // Disabled after the browser has built the form data (the name and
    // value of the submitter are sent), unless another handler cancelled it
    setTimeout(() => {
        if (!event.defaultPrevented) disableAll(form);
    }, 0);
}

// Pages restored from the history cache get their submitters back
function onPageShow(event) {
    if (!event.persisted) return;
    document.querySelectorAll('[data-ujs-disabled]').forEach(enableElement);
}

let installed = false;
export function install() {
    if (installed) return;
    installed = true;
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('submit', onSubmit);
    window.addEventListener('pageshow', onPageShow);
}
