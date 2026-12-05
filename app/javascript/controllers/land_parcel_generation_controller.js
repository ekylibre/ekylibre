import { Controller } from '@hotwired/stimulus';
import http from 'lib/http';
import { Modal } from 'components/modal';
import { translate as t } from 'services/i18n';

// Button opening the creation of land parcels (with productions) in a modal,
// for the cultivable zone of data-cultivable-zone if any (former
// pages/backend/land_parcels.js)
export default class extends Controller {
    async open() {
        const params = {};
        if (this.element.dataset.cultivableZone) params.cultivable_zone = this.element.dataset.cultivableZone;
        const response = await http.get('/backend/controller_helpers/activity_production_creations/new', { params });
        const modal = new Modal(t('front-end.land_parcel.create_modal.title'), response.data, { size: 'lg' });
        modal.open();
        modal.on('submit', 'form', (event) => {
            event.preventDefault();
            http.post(event.target.action, new FormData(event.target)).then((created) => {
                if (created.headers.location) {
                    window.location.href = created.headers.location;
                } else {
                    modal.getBodyElement().prepend('An error occured');
                }
            }).catch(({ response: failed }) => {
                if (failed.status === 400) modal.setBodyString(failed.data);
            });
        });
    }
}
