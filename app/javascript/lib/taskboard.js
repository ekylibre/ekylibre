// Taskboard of interventions: columns of selectable tasks with a header that
// stays fixed while scrolling (former backend/taskboard.js, exposed as
// ekylibre.taskboard). Getters return arrays of elements.
import { elements } from 'lib/dom';

const all = (roots, selector) => elements(roots).flatMap((root) => [...root.querySelectorAll(selector)]);
const first = (target) => elements(target)[0];

export class Taskboard {
    constructor(selector, fixHeader) {
        this.selector = selector;
        this.taskboard = document.querySelector(selector);
        this.taskboardHeaders = all(this.taskboard, '.taskboard-header');
        this.tasks = all(this.taskboard, '.tasks');
        this.taskboardOffset = this.taskboard ? this.taskboard.getBoundingClientRect().top + window.scrollY : 0;
        if (fixHeader) this.addFixedHeaderEvent();
    }

    getTaskboard() {
        return this.taskboard;
    }

    getColumns() {
        return all(this.taskboard, '.taskboard-column');
    }

    getColumnIndex(target) {
        const column = first(target) ? first(target).closest('.taskboard-column') : null;
        return column ? column.getAttribute('data-column-index') : undefined;
    }

    getColumnByIndex(index) {
        return [...document.querySelectorAll(`.taskboard-column[data-column-index="${index}"]`)];
    }

    getHeaders() {
        return this.taskboardHeaders;
    }

    getHeaderByIndex(index) {
        return all(this.getColumnByIndex(index), '.taskboard-header');
    }

    getHeaderActions() {
        return all(this.taskboardHeaders, '.actions');
    }

    getHeaderIcons(header) {
        return all(all(header, '.actions'), '.picto');
    }

    hiddenHeaderIcons(header) {
        this.getHeaderIcons(header).forEach((icon) => icon.classList.add('picto--invisible'));
    }

    displayHeaderIcons(header) {
        this.getHeaderIcons(header).forEach((icon) => icon.classList.remove('picto--invisible'));
    }

    getTasks() {
        return all(this.tasks, '.task');
    }

    getSelectFieldsTasks() {
        return all(this.getTasks(), '.task-select-field');
    }

    getCheckedSelectedFields(target) {
        const tasks = elements(target).map((element) => element.closest('.tasks')).filter(Boolean);
        return all([...new Set(tasks)], '.task-select-field input[type="checkbox"]:checked');
    }

    getCheckedSelectFieldsCount(target) {
        return this.getCheckedSelectedFields(target).length;
    }

    getCheckedTasks(target) {
        return [...new Set(this.getCheckedSelectedFields(target).map((field) => field.closest('.task')).filter(Boolean))];
    }

    getTasksByIndex(index) {
        return all(this.getColumnByIndex(index), '.tasks');
    }

    getSelectedTasksByColumnSelector(target) {
        return this.getCheckedTasks(this.getTasksByIndex(this.getColumnIndex(target)));
    }

    getColumnTasksFilledDataAttribute(target, attribute) {
        return all(this.getTasksByIndex(this.getColumnIndex(target)), '.task').filter((task) => task.getAttribute(attribute) !== '');
    }

    getColumnTasksByDataAttributeValue(target, attribute, value) {
        return all(this.getTasksByIndex(this.getColumnIndex(target)), '.task').filter((task) => task.getAttribute(attribute) === value);
    }

    addFixedHeaderEvent() {
        const content = document.getElementById('content');
        if (!content) return;
        content.addEventListener('scroll', () => {
            const fixed = content.scrollTop >= this.taskboardOffset;
            const columns = this.getColumns();
            this.getHeaders().forEach((header) => {
                header.classList.toggle('taskboard-header--fixed', fixed);
                header.style.top = fixed ? `${content.getBoundingClientRect().top + window.scrollY}px` : 'initial';
                header.style.width = fixed && columns[0] ? `${columns[0].offsetWidth}px` : 'initial';
            });
        });
    }

    addTaskClickEvent(callback) {
        this.getTasks().forEach((task) => {
            if (task.taskboardClick) return;
            task.taskboardClick = true;
            task.addEventListener('click', (event) => callback(event));
        });
    }

    addSelectTaskEvent(callback) {
        all(this.getSelectFieldsTasks(), 'input[type="checkbox"]').forEach((input) => input.addEventListener('change', (event) => callback(event)));
    }
}
