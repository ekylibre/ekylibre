// Minimal HTTP client on fetch, with the subset of the axios API used by the
// application: get/post/request resolving to { data, status, headers } and
// rejecting with an error carrying the same `response` for non-2xx statuses.
// Same origin requests are XHR for Rails (X-Requested-With): their Turbo
// Stream responses are rendered (turboStream option asks for them) and the
// redirections of their non-GET requests are followed (see XhrRedirection).
export const TURBO_STREAM = 'text/vnd.turbo-stream.html';

function csrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.content : null;
}

function buildUrl(url, params) {
    if (!params || Object.keys(params).length === 0) return url;
    const target = new URL(url, window.location.href);
    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        if (Array.isArray(value)) {
            value.forEach((item) => target.searchParams.append(`${key}[]`, item));
        } else {
            target.searchParams.append(key, value);
        }
    });
    return target.toString();
}

function buildBody(data, headers) {
    if (data === undefined || data === null) return undefined;
    if (data instanceof FormData || data instanceof URLSearchParams || data instanceof Blob || typeof data === 'string') {
        return data;
    }
    headers['Content-Type'] = 'application/json';
    return JSON.stringify(data);
}

async function parseData(response) {
    const contentType = response.headers.get('content-type') || '';
    if (response.status === 204) return null;
    const text = await response.text();
    if (contentType.includes('application/json') && text.trim() !== '') return JSON.parse(text);
    return contentType.includes('application/json') ? null : text;
}

export function isSameOrigin(url) {
    try {
        return new URL(url, window.location.href).origin === window.location.origin;
    } catch (_error) {
        return false;
    }
}

// Renders a Turbo Stream response, follows a redirection given in headers
export function handleResponse(response, text) {
    if ((response.headers.get('content-type') || '').includes(TURBO_STREAM) && window.Turbo) {
        window.Turbo.renderStreamMessage(text);
    }
    const location = response.headers.get('X-Xhr-Redirect');
    if (location && window.Turbo) {
        window.Turbo.cache.clear();
        window.Turbo.visit(location, { action: response.headers.get('X-Xhr-Redirect-Action') || 'replace' });
    }
}

export async function request({ method = 'get', url, params, data, headers = {}, turboStream = false, signal }) {
    const sameOrigin = isSameOrigin(url);
    const accept = turboStream ? `${TURBO_STREAM}, text/html;q=0.9, */*;q=0.5` : 'application/json, text/html, */*';
    const requestHeaders = { Accept: accept, ...headers };
    const verb = method.toUpperCase();
    if (sameOrigin) requestHeaders['X-Requested-With'] = 'XMLHttpRequest';
    if (verb !== 'GET' && verb !== 'HEAD' && sameOrigin && csrfToken()) {
        requestHeaders['X-CSRF-Token'] = csrfToken();
    }
    const body = buildBody(data, requestHeaders);
    const response = await fetch(buildUrl(url, params), {
        method: verb,
        headers: requestHeaders,
        body,
        credentials: 'same-origin',
        signal,
    });
    const parsed = await parseData(response);
    if (sameOrigin) handleResponse(response, typeof parsed === 'string' ? parsed : '');
    const result = {
        data: parsed,
        status: response.status,
        headers: Object.fromEntries([...response.headers.entries()].map(([key, value]) => [key.toLowerCase(), value])),
    };
    if (!response.ok) {
        const error = new Error(`Request failed with status code ${response.status}`);
        error.response = result;
        throw error;
    }
    return result;
}

export function get(url, config = {}) {
    return request({ ...config, method: 'get', url });
}

export function post(url, data, config = {}) {
    return request({ ...config, method: 'post', url, data });
}

// Requests a Turbo Stream (rendered on reception)
export function turboStream(url, config = {}) {
    return request({ method: 'get', ...config, url, turboStream: true });
}

export default { request, get, post, turboStream };
