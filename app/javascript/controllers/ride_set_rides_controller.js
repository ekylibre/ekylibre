import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Rides of a ride set: the intervention buttons get the selected rides,
// affected rides cannot be selected, and the rides get the color of their map
// layer (former backend/rides.js)
export default class extends Controller {
    connect() {
        this.requestButton = this.element.querySelector('#intervention-request');
        this.recordButton = this.element.querySelector('#new-intervention-rides');
        this.urls = [this.requestButton.href, this.recordButton.href];
        this.disableAffectedRides();
        this.unbinds = [
            onJQueryEvents(this.element, 'change', () => setTimeout(() => this.updateButtons(), 300), '#rides-list input[data-list-selector]'),
            onJQueryEvents(document, 'list:page:change', () => {
                this.disableAffectedRides();
                this.rideNames().forEach((name) => {
                    const legend = document.querySelector(`#legend-${name.toLowerCase()}`);
                    this.addColor(name, legend.querySelector('.leaflet-categories-sample').style.backgroundColor);
                });
            }),
        ];
        this.openDialog = this.openDialog.bind(this);
        this.requestButton.addEventListener('click', this.openDialog);
        // The map is set up once the page is loaded
        const colorize = () => this.colorizeFromMap();
        document.addEventListener('turbo:load', colorize, { once: true });
        this.unbinds.push(() => document.removeEventListener('turbo:load', colorize));
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
        this.requestButton.removeEventListener('click', this.openDialog);
    }

    get selectedIds() {
        return [...this.element.querySelectorAll('#rides-list input[data-list-selector]')]
            .filter((input) => input.checked && input.dataset.listSelector !== 'all')
            .map((input) => input.dataset.listSelector);
    }

    updateButtons() {
        const ids = this.selectedIds;
        [this.requestButton, this.recordButton].forEach((button, index) => {
            button.classList.toggle('disabled', ids.length === 0);
            const url = new URL(this.urls[index]);
            ids.forEach((id) => url.searchParams.append('ride_ids[]', id));
            button.setAttribute('href', url);
        });
    }

    disableAffectedRides() {
        document.querySelectorAll('.affected > .list-selector > input').forEach((input) => input.setAttribute('disabled', true));
    }

    rideNames() {
        return [...document.querySelectorAll('#rides-list [id] > td.ride-title')].map((title) => title.title);
    }

    addColor(name, color) {
        const title = document.querySelector(`[title=${name}]`);
        title.style.cssText = 'display: flex; align-items: center;';
        title.insertAdjacentHTML('afterbegin', `<div style='background-color: ${color}; height: 10px; width: 10px; border-radius: 50px; margin-right: 7px;'></div>`);
    }

    colorizeFromMap() {
        const visualization = window.jQuery('[data-visualization]');
        if (!visualization.length) return;
        const { map } = visualization.visualization('instance');
        map.on('async-layers-loaded', () => {
            const names = this.rideNames();
            Object.values(map._targets)
                .filter((target) => target.options.rideSet === true)
                .map((ride) => ({ name: ride.options.label, color: ride.options.color[0] }))
                .filter((ride) => names.includes(ride.name))
                .forEach((ride) => this.addColor(ride.name, ride.color));
        });
    }

    openDialog(event) {
        event.preventDefault();
        window.ekylibre.Dialog.open(this.requestButton.href, {
            title: this.requestButton.dataset.modalTitle,
            success: (response) => {
                // The server redirects (see XhrRedirection): follow it without evaluating the response
                const location = response.headers['x-xhr-redirect'];
                if (location) {
                    window.Turbo.visit(location, { action: 'replace' });
                } else {
                    window.location.reload();
                }
            },
        });
    }
}
