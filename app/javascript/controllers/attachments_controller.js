import { Controller } from '@hotwired/stimulus';
import { showModal } from 'lib/ekylibre_modal';
import { onJQueryEvents } from 'lib/jquery_events';

// Attachments of a record: files dropped or chosen are uploaded to the URL of
// the data-attach input, previewed in the thumbnail modal and destroyed from
// their link (former backend/attachments.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.root = $(this.element);
        this.fullWidget = false;
        this.unbinds = [
            onJQueryEvents(this.element, 'click', (event) => this.destroy(event), '*[data-attachment-destroy]'),
            onJQueryEvents(this.element, 'click', (event) => this.preview(event), '*[data-attachment-preview] .file-name, *[data-attachment-preview] .file-body'),
            onJQueryEvents(this.element, 'click', (event) => {
                event.preventDefault();
                this.fullWidget = !this.fullWidget;
                $('.attachments').toggleClass('expanded', this.fullWidget);
            }, '*[data-attachments-expand]'),
            onJQueryEvents(document, 'dragover', (event) => this.dragOver(event)),
        ];
        this.root.find('*[data-attach]').each((_index, input) => this.setupUpload($(input)));
        this.refreshPlaceholder();
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    // Files chosen or dropped on the files zone are uploaded one by one to the
    // URL of the input, with a common progress bar
    setupUpload(input) {
        const $ = window.jQuery;
        this.uploads = { loaded: {}, total: {}, pending: 0 };
        input.on('change.attachments', () => {
            [...input[0].files].forEach((file) => this.upload(input, file));
            input.val('');
        });
        const zone = this.root.find('.attachment-files');
        zone.on('dragover.attachments', (event) => event.preventDefault());
        zone.on('drop.attachments', (event) => {
            const files = event.originalEvent.dataTransfer && event.originalEvent.dataTransfer.files;
            if (!files || !files.length) return;
            event.preventDefault();
            [...files].forEach((file) => this.upload(input, file));
        });
        this.unbinds.push(() => {
            input.off('.attachments');
            zone.off('.attachments');
            $(document).off('.attachments');
        });
    }

    upload(input, file) {
        const $ = window.jQuery;
        const item = $('<div class="file"><div class="file-body"><div class="file-actions"><a href="" data-attachment-destroy="true" disabled><i></i></a></div><div class="file-name"></div></div></div>');
        item.find('.file-name').text(file.name);
        item.appendTo(this.root.find('.attachment-files')).addClass('loading');
        this.refreshPlaceholder();
        const data = new FormData();
        data.append(input.attr('name'), file);
        data.append('attachments[document_attributes][name]', file.name);
        data.append('attachments[document_attributes][key]', `${new Date().getTime()}-${file.name}`);
        data.append('attachments[document_attributes][uploaded]', true);
        const id = `${Date.now()}-${Math.random()}`;
        this.uploads.pending += 1;
        this.uploads.total[id] = file.size;
        this.root.find('.file-progress-bar .file-progress').css({ width: '0%' });
        this.root.find('.file-progress-bar').slideDown();
        const request = new XMLHttpRequest();
        request.open('POST', input.data('attach'));
        request.setRequestHeader('Accept', 'application/json');
        request.setRequestHeader('X-CSRF-Token', $('meta[name="csrf-token"]').attr('content'));
        request.upload.addEventListener('progress', (event) => {
            this.uploads.loaded[id] = event.loaded;
            const loaded = Object.values(this.uploads.loaded).reduce((sum, value) => sum + value, 0);
            const total = Object.values(this.uploads.total).reduce((sum, value) => sum + value, 0);
            this.root.find('.file-progress-bar .file-progress').css({ width: `${parseInt((loaded / total) * 100, 10)}%` });
        });
        request.addEventListener('loadend', () => {
            if (request.status >= 200 && request.status < 300) {
                this.uploaded(item, JSON.parse(request.responseText));
            } else {
                item.removeClass('loading').addClass('failed');
                item.find('*[data-attachment-destroy]').attr('title', request.statusText);
            }
            this.uploads.pending -= 1;
            if (this.uploads.pending === 0) {
                this.uploads = { loaded: {}, total: {}, pending: 0 };
                this.root.find('.file-progress-bar').slideUp();
            }
        });
        request.send(data);
    }

    uploaded(item, result) {
        item.attr('data-attachment-preview', result.path);
        item.find('.file-name').text(result.name);
        item.removeClass('loading').removeClass('failed');
        item.find('.file-body').css('background-image', `url('${result.document.thumbnail_path}')`);
        const indicator = item.find('*[data-attachment-destroy]');
        indicator.attr('href', result.path);
        indicator.removeAttr('disabled');
    }

    destroy(event) {
        const $ = window.jQuery;
        event.preventDefault();
        const file = $(event.currentTarget).closest('.file');
        const url = $(event.currentTarget).attr('href');
        if (!url) {
            file.remove();
            this.refreshPlaceholder();
            return false;
        }
        $.ajax({
            url,
            method: 'post',
            data: { _method: 'delete' },
            success: () => {
                file.remove();
                this.refreshPlaceholder();
            },
            error: () => {
                file.addClass('failed');
                console.log('Unable to delete file');
            },
        });
        return false;
    }

    preview(event) {
        const $ = window.jQuery;
        event.preventDefault();
        $.ajax({
            url: $(event.currentTarget).closest('*[data-attachment-preview]').data('attachment-preview'),
            method: 'GET',
            success(data) {
                const modal = $('*[data-attachment-thumblink-target]');
                modal.find('.modal-title').html(data.name);
                modal.find('.modal-body').html($('<iframe>').attr('src', data.document.file_path));
                showModal(modal);
            },
            error() {
                console.log('Unable to load file');
            },
        });
        return false;
    }

    dragOver(event) {
        const dropZone = window.jQuery('.attachment-files');
        if (this.dropZoneTimeout) {
            clearTimeout(this.dropZoneTimeout);
        } else {
            dropZone.addClass('in');
        }
        dropZone.toggleClass('hover', dropZone[0] != null && dropZone[0].contains(event.target));
        this.dropZoneTimeout = setTimeout(() => {
            this.dropZoneTimeout = null;
            dropZone.removeClass('in hover');
        }, 100);
    }

    refreshPlaceholder() {
        const any = this.root.find('.attachment-files .file').length > 0;
        this.root.find('.attachment-files-placeholder').toggle(!any);
        this.root.find('*[data-attachments-expand]').toggle(any);
    }
}
