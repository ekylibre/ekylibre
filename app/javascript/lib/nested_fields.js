// Nested fields of forms (links built by NestedAssociationsHelper, former
// cocoon.js): .add_fields links insert their template, .remove_fields links
// remove or hide their nested fields. Events are dispatched (bubbling) on the
// insertion node or the parent of the removed fields, with the item in
// event.detail.item:
//   cocoon:before-insert (cancelable), cocoon:after-insert,
//   cocoon:before-remove (cancelable), cocoon:after-remove
import { parseHTML } from 'lib/parseHtml';

let counter = 0;
const newId = () => new Date().getTime() + counter++;

// Item of a nested fields event
export function nestedItem(event) {
    const { detail } = event;
    return detail && detail.item;
}

export function dispatchNested(target, name, item, originalEvent, cancelable = false) {
    const event = new CustomEvent(name, { bubbles: true, cancelable, detail: { item, originalEvent } });
    return target.dispatchEvent(event);
}

function insertionNode(link) {
    const selector = link.dataset.associationInsertionNode;
    if (!selector) return link.parentElement;
    if (selector === 'this') return link;
    const traversal = link.dataset.associationInsertionTraversal;
    if (traversal === 'closest') return link.closest(selector);
    return document.querySelector(selector);
}

function contents(link) {
    const content = link.dataset.associationInsertionTemplate;
    let braced = new RegExp(`\\[new_${link.dataset.association}\\](.*?\\s)`, 'g');
    let underscored = new RegExp(`_new_${link.dataset.association}_(\\w*)`, 'g');
    if (content.replace(braced, '[0]$1') === content) {
        braced = new RegExp(`\\[new_${link.dataset.associations}\\](.*?\\s)`, 'g');
        underscored = new RegExp(`_new_${link.dataset.associations}_(\\w*)`, 'g');
    }
    const count = Math.max(parseInt(link.dataset.count, 10) || 1, 1);
    return Array.from({ length: count }, () => {
        const id = newId();
        return content.replace(braced, `[${id}]$1`).replace(underscored, `_${id}_$1`);
    });
}

function add(event, link) {
    event.preventDefault();
    event.stopPropagation();
    const node = insertionNode(link);
    if (!node) {
        console.warn("Couldn't find the element to insert the template. Make sure your `data-association-insertion-*` on `link_to_add_association` is correct.");
        return;
    }
    const method = link.dataset.associationInsertionMethod || link.dataset.associationInsertionPosition || 'before';
    contents(link).forEach((html) => {
        const fragment = parseHTML(html.trim());
        const item = fragment.firstElementChild;
        if (!dispatchNested(node, 'cocoon:before-insert', item, event, true)) return;
        if (method === 'append') node.append(fragment);
        else if (method === 'prepend') node.prepend(fragment);
        else if (method === 'after') node.after(fragment);
        else node.before(fragment);
        dispatchNested(node, 'cocoon:after-insert', item, event);
    });
}

function remove(event, link) {
    event.preventDefault();
    event.stopPropagation();
    const item = link.closest(`.${link.dataset.wrapperClass || 'nested-fields'}`);
    if (!item) return;
    const parent = item.parentElement;
    if (!dispatchNested(parent, 'cocoon:before-remove', item, event, true)) return;
    setTimeout(() => {
        if (link.classList.contains('dynamic')) {
            item.remove();
        } else {
            const destroy = link.previousElementSibling;
            if (destroy && destroy.matches('input[type=hidden]')) destroy.value = '1';
            item.style.display = 'none';
        }
        dispatchNested(parent, 'cocoon:after-remove', item, event);
    }, parseInt(parent.dataset.removeTimeout, 10) || 0);
}

// Existing items marked as destroyed (invalid form rendered again) are hidden
function hideDestroyed() {
    document.querySelectorAll('.remove_fields.existing.destroyed').forEach((link) => {
        const item = link.closest(`.${link.dataset.wrapperClass || 'nested-fields'}`);
        if (item) item.style.display = 'none';
    });
}

function click(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const addLink = target.closest('.add_fields');
    if (addLink) {
        add(event, addLink);
        return;
    }
    const removeLink = target.closest('.remove_fields.dynamic, .remove_fields.existing');
    if (removeLink) remove(event, removeLink);
}

// Installed once (lib/legacy_setup)
let installed = false;
export function install() {
    if (installed) return;
    installed = true;
    document.addEventListener('click', click);
    document.addEventListener('turbo:load', hideDestroyed);
}
