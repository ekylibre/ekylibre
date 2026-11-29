import { Controller } from '@hotwired/stimulus';
import moment from 'moment';

// Invoice date of a sale: choosing today in the picker sets the current time
// (unless today was already the picked day) (former backend/sale.js)
export default class extends Controller {
    connect() {
        // the picker is set by the date-pickers controller of the body
        const instance = this.element._flatpickr;
        if (!instance) return;
        const moment = moment;
        let lastValue;
        instance.set('onOpen', (selectedDates) => {
            lastValue = selectedDates[0];
            if (lastValue != null) lastValue = moment(lastValue);
        });
        instance.set('onValueUpdate', (selectedDates, _dateStr, picker) => {
            const selectedDate = moment(selectedDates[0]);
            const now = moment();
            if (selectedDate.isSame(now, 'day') && (lastValue == null || !selectedDate.isSame(lastValue, 'day'))) {
                picker.setDate(now.toDate(), false);
            }
            lastValue = selectedDate;
        });
    }
}
