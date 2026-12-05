import { Controller } from '@hotwired/stimulus';
import http from 'lib/http';
import { dispatch } from 'lib/dom';

// Sirene (INSEE) pre-fill widget of the new company sheets
// (entities/_sirene_prefill): searches the French business registry and fills
// the identity fields and a postal address from the chosen company.
const groupSiret = (siret) => {
    const digits = String(siret || '').replace(/\D/g, '');
    return digits.length === 14 ? digits.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, '$1 $2 $3 $4') : digits;
};

const setValue = (field, value) => {
    if (!field || value == null || value === '') return;
    field.value = value;
    dispatch(field, 'change');
};

const span = (className, text) => {
    const element = document.createElement('span');
    element.className = className;
    element.textContent = text || '';
    return element;
};

export default class extends Controller {
    static targets = ['query', 'results', 'status'];

    get i18n() {
        try {
            return JSON.parse(this.element.dataset.i18n || '{}');
        } catch (_error) {
            return {};
        }
    }

    // Enter searches (without submitting the parent form), Escape closes
    keydown(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            this.search();
        } else if (event.key === 'Escape') {
            this.closeResults();
        }
    }

    search() {
        const query = this.queryTarget.value.trim();
        if (!query) return;
        const { i18n } = this;
        this.statusTarget.textContent = i18n.searching || '';
        http.get(this.element.dataset.url, { params: { q: query } })
            .then(({ data }) => this.render((data && data.results) || []))
            .catch(() => { this.statusTarget.textContent = i18n.unavailable || ''; });
    }

    closeResults() {
        this.resultsTarget.hidden = true;
        this.resultsTarget.replaceChildren();
    }

    render(candidates) {
        const { i18n } = this;
        this.resultsTarget.replaceChildren();
        if (!candidates.length) {
            this.statusTarget.textContent = i18n.none || '';
            this.resultsTarget.hidden = true;
            return;
        }
        this.statusTarget.textContent = `${candidates.length} ${i18n.found || ''}`;
        candidates.forEach((candidate) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'sirene-result';
            button.setAttribute('role', 'option');
            button.append(span('sirene-result__name', candidate.name));
            if (candidate.active === false) {
                button.classList.add('sirene-result--inactive');
                button.append(span('sirene-result__closed', i18n.closed));
            }
            button.append(span('sirene-result__city', candidate.city), span('sirene-result__siret', groupSiret(candidate.siret)));
            button.addEventListener('click', () => {
                this.fill(candidate);
                this.closeResults();
            });
            const item = document.createElement('li');
            item.className = 'list-group-item';
            item.style.padding = '0';
            item.append(button);
            this.resultsTarget.append(item);
        });
        this.resultsTarget.hidden = false;
    }

    fill(candidate) {
        setValue(document.getElementById('entity_last_name'), candidate.name);
        setValue(document.getElementById('entity_siret_number'), candidate.siret);
        setValue(document.getElementById('entity_activity_code'), candidate.activity_code);
        setValue(document.getElementById('entity_vat_number'), candidate.vat_number);
        this.fillAddress(candidate);
        this.statusTarget.textContent = this.i18n.prefilled || '';
    }

    // Adds a postal address (nested EntityAddress) pre-filled from the
    // company, replacing a previously added one so repeated picks don't stack
    // (coordinate is derived from the mail lines by the model)
    fillAddress(candidate) {
        if (!candidate.address && !candidate.city) return;
        const container = document.getElementById('mails-field');
        const addLink = document.querySelector('#mails-field .add-mail') || document.querySelector('.add-mail');
        if (!container || !addLink) return;
        container.querySelectorAll('.nested-fields[data-sirene]').forEach((block) => block.remove());
        addLink.click(); // Nested fields are inserted synchronously
        const blocks = container.querySelectorAll('.nested-fields');
        const block = blocks[blocks.length - 1];
        if (!block) return;
        block.setAttribute('data-sirene', '1');
        const set = (suffix, value) => setValue(block.querySelector(`[id$="_${suffix}"]`), value);
        set('canal', 'mail');
        set('mail_line_1', candidate.name);
        set('mail_line_2', candidate.address_complement);
        set('mail_line_4', candidate.address);
        set('mail_line_6', candidate.city);
        set('mail_country', 'fr');
    }
}
