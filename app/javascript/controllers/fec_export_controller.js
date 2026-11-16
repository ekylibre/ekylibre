import { Controller } from '@hotwired/stimulus';

// FEC export button of the exports page (former form/submit.js)
export default class extends Controller {
    download() {
        const id = document.getElementById('financial_year_id').value;
        const position = document.getElementById('fiscal_position').value;
        const interval = document.querySelector("input[type='radio'][name='interval']:checked")?.value;
        const [format, fiscalPosition] = position.match(/(xml|text)_(.*)/).slice(1, 3);
        window.location.href = `/backend/financial-years/${id}.${format}?fiscal_position=${fiscalPosition}&interval=${interval}`;
    }
}
