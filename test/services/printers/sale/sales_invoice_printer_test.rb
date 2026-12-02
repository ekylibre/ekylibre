# == License
# Ekylibre - Simple agricultural ERP
# Copyright (C) 2008-2011 Brice Texier, Thibaud Merigon
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <http://www.gnu.org/licenses/>.
#
require 'test_helper'

module Printers
  module Sale
    class SalesInvoicePrinterTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      setup do
        @template = Minitest::Mock.new
        @template.expect :nil?, false
        @template.expect :managed?, true
        @template.expect :nature, :shipping_note
      end

      teardown do
        @template.verify
      end

      test 'should print an estimate' do
        sale = sales(:sales_001)
        assert sale.valid?, "Sales 001 must be valid (#{sale.errors.inspect})"
        printer = SalesInvoicePrinter.new(template: @template, sale: sale)
        generator = Ekylibre::DocumentManagement::DocumentGenerator.build
        pdf_data = generator.generate_pdf(template: @template, printer: printer)
        assert pdf_data
      end

      # The logo of the company is its Active Storage picture (a decorator
      # used to read the former Paperclip one)
      test 'should print an invoice with the logo of the company' do
        company = Entity.of_company
        company.picture.attach(io: File.open(fixture_file('logo.png')), filename: 'logo.png', content_type: 'image/png')
        decorated = EntityDecorator.decorate(company)
        assert decorated.has_picture?
        assert File.exist?(decorated.picture_path)

        sale = sales(:sales_001)
        printer = SalesInvoicePrinter.new(template: @template, sale: sale)
        pdf_data = Ekylibre::DocumentManagement::DocumentGenerator.build.generate_pdf(template: @template, printer: printer)
        assert pdf_data.start_with?('%PDF')
      end
    end
  end
end
