# Translation shortcuts of the core classes: 'key'.t, :key.tl, :action.ta,
# Date.today.l… (loaded before core_ext/string, which redefines
# String#translate as a character translation)

# i18n-complements core extensions pass options positionally, which Ruby 3
# no longer converts to keywords
[String, Symbol].each do |klass|
  klass.class_eval do
    def translate(options = {})
      I18n.translate(self, **options)
    end
    alias_method :t, :translate
  end
end

[String, TrueClass, FalseClass, Numeric, Date, DateTime, Time].each do |klass|
  klass.class_eval do
    def localize(options = {})
      I18n.localize(self, **options)
    end
    alias_method :l, :localize
  end
end

class ::String
  def tl(options = {}, **keywords)
    ::I18n.translate('labels.' + self, **options, **keywords)
  end
end

class ::Symbol
  def tl(options = {}, **keywords)
    ::I18n.translate('labels.' + to_s, **options, **keywords)
  end

  def ta(options = {}, **keywords)
    ::I18n.translate('rest.actions.' + to_s, **options, **keywords)
  end

  def tn(options = {}, **keywords)
    ::I18n.translate('notifications.messages.' + to_s, **options, **keywords)
  end

  # Translates with interpolated values emphasized and escaped
  def th(options = {}, **keywords)
    options = options.merge(keywords).to_h do |k, v|
      if %i[locale scope default].include?(k) || v.html_safe?
        [k, v]
      else
        [k, ('<em>' + CGI.escapeHTML(v.to_s) + '</em>').html_safe]
      end
    end
    tl(**options).html_safe
  end
end
