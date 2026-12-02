# frozen_string_literal: true

require 'kramdown'
require 'kramdown-parser-gfm'

class KramdownToHtmlService
  def self.call(...)
    new(...).call
  end

  def self.pdf(...)
    new(...).pdf
  end

  def initialize(content:)
    @content = content
  end

  def call
    document.to_html.html_safe
  end

  def pdf
    document.to_pdf
  end

  private

    attr_reader :content

    # GitHub flavoured Markdown with the kramdown extensions of the help
    # files ({:.alert}...), lines of a paragraph are not broken
    def document
      Kramdown::Document.new(content, input: 'GFM', hard_wrap: false)
    end
end
