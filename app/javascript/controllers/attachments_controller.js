import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Attachments of a record: files dropped or chosen are uploaded to the URL of
// the data-attach input, previewed in the thumbnail modal and destroyed from
// their link (former backend/attachments.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.root = $(this.element);
        this.fullWidget = false;
        this.root.find('*[data-attach]').each((_index, input) => this.setupUpload($(input)));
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
        this.refreshPlaceholder();
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    setupUpload(input) {
        const $ = window.jQuery;
        input.fileupload({
            url: input.data('attach'),
            dataType: 'json',
            dropZone: '.attachment-files',
            add: (_event, data) => {
                const file = $('<div class="file"><div class="file-body"><div class="file-actions"><a href="" data-attachment-destroy="true" disabled><i></i></a></div><div class="file-name"></div></div></div>');
                file.find('.file-name').text(data.files[0].name);
                data.context = file.appendTo(this.root.find('.attachment-files'));
                this.refreshPlaceholder();
                data.submit();
                return true;
            },
            submit: (_event, data) => {
                data.formData = {
                    'attachments[document_attributes][name]': data.files[0].name,
                    'attachments[document_attributes][key]': `${new Date().getTime()}-${data.files[0].name}`,
                    'attachments[document_attributes][uploaded]': true,
                };
                data.context.closest('.file').addClass('loading');
                this.root.find('.file-progress-bar .file-progress').css({ width: '0%' });
                this.root.find('.file-progress-bar').slideDown();
                return true;
            },
            progressall: (_event, data) => {
                this.root.find('.file-progress-bar .file-progress').css({ width: `${parseInt((data.loaded / data.total) * 100, 10)}%` });
            },
            done: (_event, data) => {
                const file = $(data.context).closest('.file');
                file.attr('data-attachment-preview', data.result.path);
                file.find('.file-name').text(data.result.name);
                file.removeClass('loading').removeClass('failed');
                file.find('.file-body').css('background-image', `url('${data.result.document.thumbnail_path}')`);
                const indicator = file.find('*[data-attachment-destroy]');
                indicator.attr('href', data.result.path);
                indicator.removeAttr('disabled');
            },
            fail: (_event, data) => {
                const file = $(data.context).closest('.file');
                file.removeClass('loading').addClass('failed');
                file.find('*[data-attachment-destroy]').attr('title', data.errorThrown);
            },
            always: () => this.root.find('.file-progress-bar').slideUp(),
        });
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
                modal.modal('show');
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
