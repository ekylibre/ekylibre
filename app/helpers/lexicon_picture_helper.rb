# frozen_string_literal: true

# Renders an <img> for a lexicon-owned agricultural picture (variety,
# production, activity_family icon). Prefers BYTEA streamed from the
# lexicon schema; falls back to an asset path if provided, and
# silently drops if neither exists — so pages don't 500 on missing icons.
module LexiconPictureHelper
  # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
  def lexicon_image_tag(domain, name, fallback: nil, **opts)
    if MasterAgriculturalPicture.extension_for(domain: domain, name: name)
      image_tag(lexicon_picture_path(picture_domain: domain, name: name), **opts)
    elsif fallback
      begin
        image_tag(fallback, **opts)
      rescue Propshaft::MissingAssetError
        ''.html_safe
      end
    else
      ''.html_safe
    end
  end
end
