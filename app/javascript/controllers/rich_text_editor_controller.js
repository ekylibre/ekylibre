import { Controller } from '@hotwired/stimulus';

// TinyMCE editor of a textarea (email templates). TinyMCE is loaded on demand
// (its pins are not preloaded) and the editor is removed when the textarea
// leaves the page, so Turbo visits build a new one.
const LANGUAGES = { fra: 'fr-FR' };

let loading = null;

function loadTinymce(language) {
  loading ||= (async () => {
    const { default: tinymce } = await import('tinymce');
    // These parts register themselves on the global tinymce set by the core
    await Promise.all([
      import('tinymce/models/dom/model.js'),
      import('tinymce/themes/silver/theme.js'),
      import('tinymce/icons/default/icons.js'),
      import('tinymce/plugins/link/plugin.js'),
      import('tinymce/plugins/image/plugin.js'),
      import('tinymce/skins/ui/oxide/skin.js'),
      import('tinymce/skins/ui/oxide/content.js'),
      import('tinymce/skins/content/default/content.js'),
    ]);
    if (language === 'fr-FR') await import('tinymce-i18n/langs8/fr-FR.js');
    return tinymce;
  })();
  return loading;
}

export default class extends Controller {
  async connect() {
    const language = LANGUAGES[document.documentElement.dataset.langIso3];
    const tinymce = await loadTinymce(language);
    if (!this.element.isConnected) return;

    const [editor] = await tinymce.init({
      target: this.element,
      license_key: 'gpl',
      language,
      // Skins come from the pinned skin.js/content.js modules
      skin_url: 'default',
      content_css: 'default',
      plugins: ['image', 'link'],
      toolbar: ['styles | bold italic | undo redo', 'image | link'],
      menubar: false,
      promotion: false,
    });
    // Disconnected while TinyMCE was initializing
    if (this.element.isConnected) {
      this.editor = editor;
    } else {
      editor?.remove();
    }
  }

  disconnect() {
    this.editor?.remove();
    this.editor = null;
  }
}
