import { Controller } from '@hotwired/stimulus';
import { showModal } from 'lib/ekylibre_modal';
import { on, slideDown, slideUp, toggle } from 'lib/dom';
import http from 'lib/http';

// Attachments of a record: files dropped or chosen are uploaded to the URL of
// the data-attach input, previewed in the thumbnail modal and destroyed from
// their link (former backend/attachments.js)
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);

export default class extends Controller {
    connect() {
        this.fullWidget = false;
        this.unbinds = [
            on(this.element, 'click', '*[data-attachment-destroy]', (event, link) => this.destroy(event, link)),
            on(this.element, 'click', '*[data-attachment-preview] .file-name, *[data-attachment-preview] .file-body', (event, element) => this.preview(event, element)),
            on(this.element, 'click', '*[data-attachments-expand]', (event) => {
                event.preventDefault();
                this.fullWidget = !this.fullWidget;
                document.querySelectorAll('.attachments').forEach((attachments) => attachments.classList.toggle('expanded', this.fullWidget));
            }),
            on(document, 'dragover', (event) => this.dragOver(event)),
        ];
        all(this.element, '*[data-attach]').forEach((input) => this.setupUpload(input));
        this.refreshPlaceholder();
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    // Files chosen or dropped on the files zone are uploaded one by one to the
    // URL of the input, with a common progress bar
    setupUpload(input) {
        this.uploads = { loaded: {}, total: {}, pending: 0 };
        this.unbinds.push(on(input, 'change', () => {
            [...input.files].forEach((file) => this.upload(input, file));
            input.value = '';
        }));
        all(this.element, '.attachment-files').forEach((zone) => {
            this.unbinds.push(on(zone, 'dragover', (event) => event.preventDefault()));
            this.unbinds.push(on(zone, 'drop', (event) => {
                const files = event.dataTransfer && event.dataTransfer.files;
                if (!files || !files.length) return;
                event.preventDefault();
                [...files].forEach((file) => this.upload(input, file));
            }));
        });
    }

    setProgress(width) {
        all(this.element, '.file-progress-bar .file-progress').forEach((progress) => { progress.style.width = width; });
    }

    upload(input, file) {
        const item = document.createElement('div');
        item.className = 'file loading';
        item.innerHTML = '<div class="file-body"><div class="file-actions"><a href="" data-attachment-destroy="true" disabled><i></i></a></div><div class="file-name"></div></div>';
        item.querySelector('.file-name').textContent = file.name;
        const zone = this.element.querySelector('.attachment-files');
        if (zone) zone.append(item);
        this.refreshPlaceholder();
        const data = new FormData();
        data.append(input.getAttribute('name'), file);
        data.append('attachments[document_attributes][name]', file.name);
        data.append('attachments[document_attributes][key]', `${new Date().getTime()}-${file.name}`);
        data.append('attachments[document_attributes][uploaded]', true);
        const id = `${Date.now()}-${Math.random()}`;
        this.uploads.pending += 1;
        this.uploads.total[id] = file.size;
        this.setProgress('0%');
        slideDown(this.element.querySelectorAll('.file-progress-bar'));
        const request = new XMLHttpRequest();
        request.open('POST', input.dataset.attach);
        request.setRequestHeader('Accept', 'application/json');
        const token = document.querySelector('meta[name="csrf-token"]');
        if (token) request.setRequestHeader('X-CSRF-Token', token.content);
        request.upload.addEventListener('progress', (event) => {
            this.uploads.loaded[id] = event.loaded;
            const loaded = Object.values(this.uploads.loaded).reduce((sum, value) => sum + value, 0);
            const total = Object.values(this.uploads.total).reduce((sum, value) => sum + value, 0);
            this.setProgress(`${parseInt((loaded / total) * 100, 10)}%`);
        });
        request.addEventListener('loadend', () => {
            if (request.status >= 200 && request.status < 300) {
                this.uploaded(item, JSON.parse(request.responseText));
            } else {
                item.classList.remove('loading');
                item.classList.add('failed');
                all(item, '*[data-attachment-destroy]').forEach((link) => link.setAttribute('title', request.statusText));
            }
            this.uploads.pending -= 1;
            if (this.uploads.pending === 0) {
                this.uploads = { loaded: {}, total: {}, pending: 0 };
                slideUp(this.element.querySelectorAll('.file-progress-bar'));
            }
        });
        request.send(data);
    }

    uploaded(item, result) {
        item.setAttribute('data-attachment-preview', result.path);
        item.querySelector('.file-name').textContent = result.name;
        item.classList.remove('loading', 'failed');
        item.querySelector('.file-body').style.backgroundImage = `url('${result.document.thumbnail_path}')`;
        all(item, '*[data-attachment-destroy]').forEach((indicator) => {
            indicator.setAttribute('href', result.path);
            indicator.removeAttribute('disabled');
        });
    }

    destroy(event, link) {
        event.preventDefault();
        const file = link.closest('.file');
        const url = link.getAttribute('href');
        if (!url) {
            file.remove();
            this.refreshPlaceholder();
            return;
        }
        http.post(url, new URLSearchParams({ _method: 'delete' })).then(() => {
            file.remove();
            this.refreshPlaceholder();
        }).catch(() => {
            file.classList.add('failed');
            console.log('Unable to delete file');
        });
    }

    preview(event, element) {
        event.preventDefault();
        const url = element.closest('*[data-attachment-preview]').dataset.attachmentPreview;
        http.get(url).then(({ data }) => {
            const modal = document.querySelector('*[data-attachment-thumblink-target]');
            if (!modal) return;
            modal.querySelectorAll('.modal-title').forEach((title) => { title.innerHTML = data.name; });
            modal.querySelectorAll('.modal-body').forEach((body) => {
                const frame = document.createElement('iframe');
                frame.src = data.document.file_path;
                body.replaceChildren(frame);
            });
            showModal(modal);
        }).catch(() => console.log('Unable to load file'));
    }

    dragOver(event) {
        const zones = document.querySelectorAll('.attachment-files');
        if (this.dropZoneTimeout) {
            clearTimeout(this.dropZoneTimeout);
        } else {
            zones.forEach((zone) => zone.classList.add('in'));
        }
        zones.forEach((zone) => zone.classList.toggle('hover', zone.contains(event.target)));
        this.dropZoneTimeout = setTimeout(() => {
            this.dropZoneTimeout = null;
            zones.forEach((zone) => zone.classList.remove('in', 'hover'));
        }, 100);
    }

    refreshPlaceholder() {
        const any = all(this.element, '.attachment-files .file').length > 0;
        toggle(all(this.element, '.attachment-files-placeholder'), !any);
        toggle(all(this.element, '*[data-attachments-expand]'), any);
    }
}
