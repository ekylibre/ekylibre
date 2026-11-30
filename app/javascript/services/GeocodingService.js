import http from "lib/http";

import getCountryISO3 from 'lib/countryIso3';

class HereGeocoder {
    constructor(options) {
        this.apiKey = options.apiKey;
    }

    async suggest(address, country) {
        const action = 'geocode';
        try {
            const response = await http.get(this.url(action, address, country));
            return response.data.items;
        } catch (err) {
            console.error(err);
        }
    }

    async geocode(address) {
        const action = 'geocode';
        try {
            const response = await http.get(this.url(action, address));
            return response.data.items;
        } catch (err) {
            console.error(err);
        }
    }

    url(action, address, country) {
        const url = new URL(`https://autocomplete.search.hereapi.com/v1/${action}`);
        url.searchParams.append('apiKey', this.apiKey);
        url.searchParams.append('q', address);
        if (country) {
            url.searchParams.append('in', `countryCode:${getCountryISO3(country.toUpperCase())}`);
        }
        return url;
    }
}

// Key of the HERE API given by the layout (meta here-api-key, from the
// HERE_API_KEY environment variable of the server)
function hereApiKey() {
    const meta = document.querySelector('meta[name="here-api-key"]');
    return meta ? meta.content : null;
}

export class GeocodingService {
    constructor() {
        const apiKey = hereApiKey();
        this.hereGeocoder = apiKey ? new HereGeocoder({ apiKey }) : null;
    }

    // No suggestion without key or when the API fails
    suggest(address, country) {
        if (!this.hereGeocoder) return Promise.resolve([]);
        return this.hereGeocoder.suggest(address, country).then((suggestions) => (suggestions || []).map((suggestion) => suggestion.address.label));
    }

    geocode(address) {
        if (!this.hereGeocoder) return Promise.resolve(undefined);
        return this.hereGeocoder.geocode(address).then((suggestions) => (suggestions || []).map((suggestion) => suggestion.position)[0]);
    }
}
