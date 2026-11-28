// Rails unobtrusive behaviours used by the views (replaces jquery_ujs and
// remotipart), installed once by legacy.js:
// - data-confirm on links, buttons and forms (the confirm event can cancel
//   it, confirm:complete follows)
// - data-method links, submitted with a hidden form (_method, CSRF token)
// - data-remote links, buttons, fields (data-url) and forms (multipart
//   ones included) sent with AJAX; they trigger ajax:before (cancelable),
//   ajax:beforeSend, ajax:success, ajax:error and ajax:complete with the
//   jquery_ujs arguments
// - Turbo Stream responses of jQuery requests are rendered, JavaScript
//   responses are never evaluated
// - the CSRF token header of the same origin jQuery requests, and the
//   redirections of their non-GET requests (X-Xhr-Redirect)
const TURBO_STREAM = 'text/vnd.turbo-stream.html';
const LINKS = 'a[data-confirm], a[data-method], a[data-remote]:not([disabled])';
const BUTTONS = 'button[data-remote]:not([form]):not(form button), button[data-confirm]:not([form]):not(form button)';
const FIELDS = 'select[data-remote], input[data-remote], textarea[data-remote]';
const FORMS = 'form:not([data-turbo=true])';
const SUBMITTERS = `${FORMS} input[type=submit], ${FORMS} input[type=image], ${FORMS} button[type=submit], ${FORMS} button:not([type]), input[type=submit][form], input[type=image][form], button[type=submit][form], button[form]:not([type])`;

const $ = (...args) => window.jQuery(...args);

function csrfToken() {
    return $('meta[name=csrf-token]').attr('content');
}

function csrfParam() {
    return $('meta[name=csrf-param]').attr('content');
}

function isCrossDomain(url) {
    try {
        return new URL(url, window.location.href).origin !== window.location.origin;
    } catch (_error) {
        return true;
    }
}

function isRemote(element) {
    return element.data('remote') !== undefined && element.data('remote') !== false;
}

// Triggers the event and tells if no handler returned false
function fire(element, name, data) {
    const event = window.jQuery.Event(name);
    element.trigger(event, data);
    return event.result !== false;
}

function allowAction(element) {
    const message = element.data('confirm');
    if (!message) return true;
    if (!fire(element, 'confirm')) return false;
    // eslint-disable-next-line no-alert
    const answer = window.confirm(message);
    return fire(element, 'confirm:complete', [answer]) && answer;
}

function stopEverything(event) {
    $(event.target).trigger('ujs:everythingStopped');
    event.stopImmediatePropagation();
    return false;
}

function handleMethod(link) {
    const href = link.attr('href');
    const form = $('<form method="post"></form>').attr('action', href);
    form.append($('<input type="hidden" name="_method">').val(link.data('method')));
    if (csrfParam() !== undefined && csrfToken() !== undefined && !isCrossDomain(href)) {
        form.append($('<input type="hidden">').attr('name', csrfParam()).val(csrfToken()));
    }
    if (link.attr('target')) form.attr('target', link.attr('target'));
    form.hide().appendTo('body');
    form[0].submit();
}

function requestOf(element) {
    if (element.is('form')) {
        const button = element.data('ujs:submit-button');
        element.data('ujs:submit-button', null);
        const method = (element.data('ujs:submit-button-formmethod') || element.attr('method') || 'GET').toUpperCase();
        const url = element.data('ujs:submit-button-formaction') || element.attr('action');
        if (method === 'GET') {
            const data = element.serializeArray();
            if (button) data.push(button);
            return { method, url, data: window.jQuery.param(data) };
        }
        const data = new FormData(element[0]);
        if (button) data.append(button.name, button.value);
        return { method, url, data, processData: false, contentType: false };
    }
    if (element.is(FIELDS) || element.is(BUTTONS)) {
        let data = element.serialize();
        if (element.data('params')) data = `${data}&${element.data('params')}`;
        return { method: element.data('method') || (element.is(BUTTONS) ? 'get' : undefined), url: element.data('url'), data };
    }
    return { method: element.data('method'), url: element.attr('href'), data: element.data('params') || null };
}

// Sends the remote element with AJAX
export function handleRemote(element) {
    if (!fire(element, 'ajax:before')) return false;
    const { method, url, data, processData, contentType } = requestOf(element);
    const dataType = element.data('type');
    const options = {
        type: method || 'GET',
        data,
        dataType: dataType === 'script' ? 'text' : dataType,
        beforeSend(xhr, settings) {
            if (!dataType || dataType === 'script') xhr.setRequestHeader('accept', `${TURBO_STREAM}, text/html;q=0.9, */*;q=0.5`);
            if (!fire(element, 'ajax:beforeSend', [xhr, settings])) return false;
            element.trigger('ajax:send', xhr);
            return true;
        },
        success(response, status, xhr) {
            element.trigger('ajax:success', [response, status, xhr]);
        },
        complete(xhr, status) {
            element.trigger('ajax:complete', [xhr, status]);
        },
        error(xhr, status, error) {
            element.trigger('ajax:error', [xhr, status, error]);
        },
        crossDomain: isCrossDomain(url || window.location.href),
    };
    if (processData === false) Object.assign(options, { processData, contentType });
    if (url) options.url = url;
    return window.jQuery.ajax(options);
}

export function install() {
    const jQuery = window.jQuery;
    const document$ = $(document);
    // Server JavaScript responses are never evaluated: script requests
    // accept Turbo Streams, rendered once received by any jQuery request
    jQuery.ajaxSetup({ accepts: { script: `${TURBO_STREAM}, text/javascript;q=0.5` }, converters: { 'text script': (text) => text } });
    document$.on('ajaxSuccess.ujs', (_event, xhr) => {
        if ((xhr.getResponseHeader('content-type') || '').includes(TURBO_STREAM)) window.Turbo.renderStreamMessage(xhr.responseText);
    });
    // Redirections of non-GET requests (see XhrRedirection)
    document$.on('ajaxComplete.ujs', (_event, xhr) => {
        const location = xhr.getResponseHeader('X-Xhr-Redirect');
        if (!location) return;
        window.Turbo.cache.clear();
        window.Turbo.visit(location, { action: xhr.getResponseHeader('X-Xhr-Redirect-Action') || 'replace' });
    });
    jQuery.ajaxPrefilter((options, _originalOptions, xhr) => {
        if (!options.crossDomain && csrfToken()) xhr.setRequestHeader('X-CSRF-Token', csrfToken());
    });
    document$.on('click.ujs', LINKS, function onLinkClick(event) {
        const link = $(this);
        const method = link.data('method');
        const metaClick = event.metaKey || event.ctrlKey;
        if (!allowAction(link)) return stopEverything(event);
        if (isRemote(link)) {
            if (metaClick && (!method || method === 'GET') && !link.data('params')) return true;
            handleRemote(link);
            return false;
        }
        if (method) {
            handleMethod(link);
            return false;
        }
        return undefined;
    });
    document$.on('click.ujs', BUTTONS, function onButtonClick(event) {
        const button = $(this);
        if (!allowAction(button) || !isRemote(button)) return stopEverything(event);
        handleRemote(button);
        return false;
    });
    document$.on('change.ujs', FIELDS, function onFieldChange(event) {
        const field = $(this);
        if (!allowAction(field) || !isRemote(field)) return stopEverything(event);
        handleRemote(field);
        return false;
    });
    document$.on('submit.ujs', FORMS, function onSubmit(event) {
        const form = $(this);
        if (!allowAction(form)) return stopEverything(event);
        if (isRemote(form)) {
            handleRemote(form);
            return false;
        }
        return undefined;
    });
    document$.on('click.ujs', SUBMITTERS, function onSubmitterClick(event) {
        const button = $(this);
        if (!allowAction(button)) return stopEverything(event);
        const name = button.attr('name');
        let form = button.closest('form');
        if (form.length === 0) form = $(`#${button.attr('form')}`);
        form.data('ujs:submit-button', name ? { name, value: button.val() } : null);
        form.data('ujs:submit-button-formaction', button.attr('formaction'));
        form.data('ujs:submit-button-formmethod', button.attr('formmethod'));
        return undefined;
    });
}
