# frozen_string_literal: true

# Redirections of XHR non-GET requests (remote forms and links, jQuery
# requests) are answered with the location in the X-Xhr-Redirect header and
# the X-Xhr-Redirect-Action header (replace or advance): lib/ujs follows them
# with a Turbo visit.
module XhrRedirection
  def redirect_to(url = {}, options = {})
    turbo = options.delete(:turbo)

    super.tap do
      visit_location_with_turbo(location, turbo) if turbo != false && request.xhr? && !request.get?
    end
  end

  private

    def visit_location_with_turbo(location, action)
      visit_options = { action: action.to_s == 'advance' ? 'advance' : 'replace' }

      self.status = 200
      response.headers['X-Xhr-Redirect'] = location
      response.headers['X-Xhr-Redirect-Action'] = visit_options[:action]
      response.delete_header('Location')
      self.content_type = 'text/plain'
      self.response_body = ''
    end
end
