# xml_errors_parser (FEC structure checks) passes the interpolations of its
# messages as a positional Hash, which Ruby 3 no longer converts to keywords
module XmlErrorsParser
  class ErrorMessageBuilder
    def build
      ::I18n.t("xsd_errors.#{@code}", **@tokens.to_h.symbolize_keys, default: :'xsd_errors.unkown', error_code: @code)
    end
  end
end
