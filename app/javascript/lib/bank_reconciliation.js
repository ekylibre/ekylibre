// Bank reconciliation of a cash: bank statement items and journal entry
// items are selected and lettered together (former backend/bank_statements.js).
// Lines are the .reconciliation-item elements.
import { eventDetail } from 'lib/ujs';
import { dispatch, hide, show } from 'lib/dom';
import { sum } from 'lib/calcul';
import http from 'lib/http';
import { I18n } from 'services/i18n';
import moment from 'moment';

const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const one = (root, selector) => (root ? root.querySelector(selector) : null);
const linesIn = (lines, selector) => lines.flatMap((line) => all(line, selector));
const setText = (elements, text) => elements.forEach((element) => { element.textContent = text; });

// Form parameters (with arrays as name[]=value)
function formParams(params) {
    const body = new URLSearchParams();
    Object.entries(params).forEach(([name, value]) => {
        if (Array.isArray(value)) value.forEach((item) => body.append(`${name}[]`, item));
        else if (value != null) body.append(name, value);
    });
    return body;
}

// Reconciliation of the page (set by the bank-reconciliation controller)
let current = null;

export function currentReconciliation() {
    return current;
}

export function setCurrentReconciliation(reconciliation) {
    current = reconciliation;
}

export class BankReconciliation {
    constructor(precision) {
        this.precision = precision;
    }

    initialize() {
        return this.uiUpdate();
    }

    // Accessors

    closestLine(element) {
        return element.closest('.reconciliation-item');
    }

    // New bank statement items

    createBankStatementItem(date) {
        if (this.addBankStatementItemInDateSection(date)) return;
        this.addBankStatementItemInDateSection(date);
    }

    addBankStatementItemInDateSection(date) {
        const formatedDate = moment(date).format('YYYY-MM-DD');
        const paragraph = document.querySelector(`p[data-date='${formatedDate}']`);
        const dateSection = paragraph ? paragraph.closest('.date-section') : null;
        if (!dateSection) return false;
        dateSection.classList.remove('hidden');
        const links = [...dateSection.children].filter((child) => child.matches('.date-header')).flatMap((header) => all(header, 'a'));
        if (!links.length) return false;
        links.forEach((link) => link.click());
        return true;
    }

    // Adds bank statement items from the selected journal entry items
    completeJournalEntryItems(clickedLine) {
        const params = { name: (one(clickedLine, '.name') || {}).innerHTML };
        const selected = this.lines().filter((line) => line.matches('[data-type=journal_entry_item].selected'));
        const balance = sum(linesIn(selected, '.debit')) - sum(linesIn(selected, '.credit'));
        if (balance > 0) {
            params.credit = balance;
        } else {
            params.debit = -balance;
        }
        const date = this.dateForLine(clickedLine);
        const header = (one(document, `.date-header p[data-date='${date}']`) || { parentElement: null }).parentElement;
        const buttons = header && header.matches('.date-header') ? all(header, 'a') : [];
        buttons.forEach((button) => {
            button.addEventListener('ajax:beforeSend', (event) => {
                const [, settings] = eventDetail(event);
                Object.entries(params).forEach(([key, value]) => { settings.url += `&bank_statement_item[${key}]=${value}`; });
            }, { once: true });
            // ajax:complete ensures the elements are already added
            button.addEventListener('ajax:complete', (event) => {
                const [, status] = eventDetail(event);
                if (status === 'success') this.uiUpdate();
            }, { once: true });
            button.click();
        });
        return buttons;
    }

    // Removes bank statement items

    destroyLine(line) {
        if (line.dataset.id != null) return this.deleteLine(line);
        return this.destroyBankStatementItem(line);
    }

    destroyBankStatementItem(item) {
        if (!item) return undefined;
        const letter = this.reconciliationLetter(item);
        this.removeLine(item);
        this.clearLinesWithReconciliationLetter(letter);
        this.reconciliateSelectedLinesIfValid();
        return this.uiUpdate();
    }

    removeLine(line) {
        const form = line.closest('form');
        const parent = line.closest('.date-section');
        const siblings = all(parent, '.reconciliation-item');
        line.remove();
        if (form) form.remove();
        if (parent && siblings.length <= 1) parent.classList.add('hidden');
    }

    // Selection

    selectLine(line) {
        if (this.isLineReconciliated(line) || Number.isNaN(this.idForLine(line)) || this.isLineLocked(line)) return undefined;
        line.classList.add('selected');
        this.reconciliateSelectedLinesIfValid();
        return this.uiUpdate();
    }

    deselectLine(line) {
        line.classList.remove('selected');
        this.reconciliateSelectedLinesIfValid();
        return this.uiUpdate();
    }

    // Reconciliation

    clearAllReconciliationLetters() {
        const letters = [...new Set(this.reconciliatedLines().map((line) => this.reconciliationLetter(line)))];
        letters.forEach((letter) => this.clearLinesWithReconciliationLetter(letter));
        return this.uiUpdate();
    }

    clearReconciliationLetterFromLine(line) {
        const letter = this.reconciliationLetter(line);
        if (!letter) return undefined;
        this.clearLinesWithReconciliationLetter(letter);
        return this.uiUpdate();
    }

    autoReconciliate() {
        const notReconciliated = this.notReconciliatedLines();
        const bankItems = notReconciliated.filter((line) => line.matches('[data-type=bank_statement_item]'));
        const journalItems = notReconciliated.filter((line) => line.matches('[data-type=journal_entry_item]'));
        bankItems.forEach((item) => {
            const date = this.dateForLine(item);
            const credit = this.creditForLine(item);
            const debit = this.debitForLine(item);
            if (this.filterLinesBy(bankItems, { date, credit, debit }).length !== 1) return;
            const similarJournalItems = this.filterLinesBy(journalItems, { date, credit: debit, debit: credit });
            if (similarJournalItems.length !== 1) return;
            this.letterItems([item, ...similarJournalItems]);
        });
        return this.uiUpdate();
    }

    reconciliateSelectedLinesIfValid() {
        const selected = this.lines().filter((line) => line.classList.contains('selected'));
        if (!this.areLinesValidForReconciliation(selected)) return undefined;
        return this.letterItems(selected);
    }

    areLinesValidForReconciliation(lines) {
        if (!lines.length) return false;
        const balance = (type) => {
            const items = lines.filter((line) => line.matches(`[data-type=${type}]`));
            return Math.round((sum(linesIn(items, '.debit')) - sum(linesIn(items, '.credit'))) * 10 ** this.precision);
        };
        return balance('journal_entry_item') === -balance('bank_statement_item');
    }

    clearLinesWithReconciliationLetter(letter) {
        if (!letter) return undefined;
        return this.unletterItems(letter);
    }

    reconciliatedLines() {
        return this.lines().filter((line) => this.isLineReconciliated(line));
    }

    notReconciliatedLines() {
        return this.lines().filter((line) => !this.isLineReconciliated(line));
    }

    isLineReconciliated(line) {
        return !!this.reconciliationLetter(line);
    }

    isLineLocked(line) {
        return all(line, '.locked i').length === 1;
    }

    linesWithReconciliationLetter(letter) {
        return this.lines().filter((line) => this.reconciliationLetter(line) === letter);
    }

    reconciliationLetter(line) {
        return all(line, '.details .letter').map((letter) => letter.textContent).join('');
    }

    // Interface

    uiUpdate() {
        this.showOrHideClearButtons();
        this.showOrHideCompleteButtons();
        this.showOrHideNewPaymentButtons();
        return this.showOrHideReconciliatedLines();
    }

    showOrHideClearButtons() {
        this.reconciliatedLines().forEach((line) => {
            const letter = this.reconciliationLetter(line);
            const bankItem = one(document, `.reconciliation-item[data-type='bank_statement_item'][data-letter='${letter}']`);
            const bankStatementId = line.dataset.bankStatementId || (bankItem ? bankItem.dataset.bankStatementId : undefined);
            all(line, '.details').forEach((details) => { details.innerHTML = this.clearButtonTemplate(bankStatementId, letter); });
        });
        this.notReconciliatedLines().forEach((line) => {
            all(line, '.details').forEach((details) => { details.innerHTML = "<div class='letter'></div>"; });
        });
    }

    clearButtonTemplate(bankStatementId, letter) {
        const removeLabel = I18n.t('front-end.bank_reconciliation.remove');
        return `<div class='letter'>${letter}</div> <a href='/backend/bank-reconciliation/letters/${bankStatementId}?letter=${letter}' data-remote='true' rel='nofollow' data-method='delete' id='clear'> <i></i> <span>${removeLabel}</span> </a>`;
    }

    showOrHideCompleteButtons() {
        this.showAndHideLinkForCollection('complete',
            all(document, '[data-type=journal_entry_item].selected .details a'),
            all(document, '[data-type=journal_entry_item]:not(.selected) .details a'));
    }

    showAndHideLinkForCollection(linkType, toShow, toHide) {
        toShow.forEach((link) => {
            link.id = linkType;
            all(link, 'span').forEach((span) => { span.innerHTML = link.getAttribute(`data-name-${linkType}`) || ''; });
        });
        toHide.forEach((link) => {
            if (link.id !== linkType) return;
            all(link, 'span').forEach((span) => { span.innerHTML = ''; });
            link.id = '';
        });
    }

    setButtonActiveState(buttons, enabled) {
        const setDisabled = (element) => {
            if (enabled) element.removeAttribute('disabled'); else element.setAttribute('disabled', 'disabled');
        };
        buttons.forEach((button) => {
            const group = button.closest('.btn-group');
            if (button.classList.contains('btn')) {
                setDisabled(button);
                if (group) setDisabled(group);
            } else if (group) {
                [...group.children].filter((child) => child.matches('button')).forEach(setDisabled);
            }
        });
    }

    showOrHideNewPaymentButtons() {
        const selectedBank = this.lines().filter((line) => line.matches('[data-type=bank_statement_item].selected'));
        const selectedJournal = this.lines().filter((line) => line.matches('[data-type=journal_entry_item].selected'));
        if (selectedBank.length > 0 || selectedJournal.length > 0) this.updateIdsInButtons();
        this.setButtonActiveState(all(document, 'a.from-selected-bank'), selectedBank.length > 0);
        this.setButtonActiveState(all(document, 'a.from-selected-journal'), selectedJournal.length > 0);
        this.setButtonActiveState(all(document, 'a.gap-creation'), selectedBank.length > 0 && selectedJournal.length > 0);
    }

    showOrHideReconciliatedLines() {
        const hideLettered = one(document, '#hide-lettered');
        if (hideLettered && hideLettered.checked) {
            hide(this.reconciliatedLines());
        } else {
            show(this.reconciliatedLines());
        }
    }

    updateIdsInButtons() {
        this.updateIdsInButtonsFor('.from-selected-bank, .gap-creation', 'bank_statement_item');
        this.updateIdsInButtonsFor('.from-selected-journal, .gap-creation', 'journal_entry_item');
    }

    updateIdsInButtonsFor(selector, type) {
        const ids = this.lines().filter((line) => line.matches(`[data-type=${type}].selected`)).map((line) => this.idForLine(line));
        const withQuestionMark = new RegExp('.*/\\w+(\\?).*?');
        const idSpace = new RegExp(`(.(?!/)*/\\w+\\?.*?)(&?${type}_ids\\[\\]=.*)+(&.*)?`);
        all(document, selector).forEach((button) => {
            let url = button.getAttribute('href');
            if (!idSpace.exec(url)) url += `${withQuestionMark.exec(url) ? '&' : '?'}${type}_ids[]=PLACEHOLDER`;
            url = url.replace(idSpace, `$1&${type}_ids[]=${ids.join(`&${type}_ids[]=`)}$3`);
            button.setAttribute('href', url);
        });
    }

    // Requests

    letterItems(lines) {
        const idsOf = (type) => lines.filter((line) => line.matches(`:not(.lettered)[data-type=${type}]`)).map((line) => this.idForLine(line));
        const params = formParams({
            cash_id: (one(document, '#cash_id') || {}).value,
            journal_entry_items: idsOf('journal_entry_item'),
            bank_statement_items: idsOf('bank_statement_item'),
        });
        return http.post('/backend/bank-reconciliation/letters', params).then(({ data: response }) => {
            setText(linesIn(lines, '.details .letter'), response.letter);
            lines.forEach((line) => {
                line.classList.remove('selected');
                line.classList.add('lettered');
            });
            linesIn(lines, '.debit, .credit').forEach((element) => dispatch(element, 'change'));
            this.uiUpdate();
            return true;
        }).catch((error) => {
            // eslint-disable-next-line no-alert
            alert('Error while lettering the lines.');
            console.log(error);
            return false;
        });
    }

    unletterItems(letter) {
        const params = formParams({ cash_id: (one(document, '#cash_id') || {}).value, letter });
        return http.request({ method: 'delete', url: '/backend/bank-reconciliation/letters/', data: params }).then(({ data: response }) => {
            const lines = this.linesWithReconciliationLetter(response.letter);
            setText(linesIn(lines, '.details .letter'), '');
            lines.forEach((line) => line.classList.remove('lettered'));
            linesIn(lines, '.debit, .credit').forEach((element) => dispatch(element, 'change'));
            this.uiUpdate();
            return true;
        }).catch((error) => {
            // eslint-disable-next-line no-alert
            alert('Error while unlettering the lines.');
            console.log(error);
            return false;
        });
    }

    deleteLine(line) {
        return http.request({ method: 'delete', url: `/backend/bank-statement-items/${line.dataset.id}` }).then(({ data: response }) => {
            this.destroyBankStatementItem(one(document, `.reconciliation-item[data-id='${response.id}']`));
            return true;
        }).catch((error) => {
            // eslint-disable-next-line no-alert
            alert('Error while deleting the line.');
            console.log(error);
            return false;
        });
    }

    // Helpers

    lines() {
        return all(document, '.reconciliation-item');
    }

    filterLinesBy(lines, { date, debit, credit }) {
        return lines.filter((line) => this.dateForLine(line) === date && this.debitForLine(line) === debit && this.creditForLine(line) === credit);
    }

    // Date of the closest previous date header
    dateForLine(line) {
        let sibling = line.previousElementSibling;
        while (sibling && !sibling.matches('.date-header')) sibling = sibling.previousElementSibling;
        return sibling ? all(sibling, 'p').map((paragraph) => paragraph.textContent).join('') : '';
    }

    creditForLine(line) {
        return this.floatValue(all(line, '.credit'));
    }

    debitForLine(line) {
        return this.floatValue(all(line, '.debit'));
    }

    floatValue(elements) {
        if (!elements.length) return 0;
        const value = elements[0].matches('input') ? elements[0].value : elements.map((element) => element.textContent).join('');
        return parseFloat(value || 0);
    }

    idForLine(line) {
        return parseInt(line.dataset.id, 10);
    }
}
