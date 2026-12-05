# ##### BEGIN LICENSE BLOCK #####
# Ekylibre - Simple agricultural ERP
# Copyright (C) 2009-2015 Brice Texier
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
# ##### END LICENSE BLOCK #####

module Backend
  class FormBuilder < SimpleForm::FormBuilder
    def referenced_nomenclature(association, options = {})
      klass = @object.class
      reflection = klass.nomenclature_reflections[association]
      raise ArgumentError.new("Invalid nomenclature reflection: #{association}") unless reflection

      options[:collection] ||= reflection.klass.selection
      options[:label] ||= klass.human_attribute_name(association)
      input(reflection.foreign_key, options)
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def list_input(association, options = {})
      # TODO
    end

    # Display a selector with "new" button
    def referenced_association(association, options = {})
      return self.association(association, options) if options[:as] == :hidden

      options = referenced_association_input_options(association, options)
      input(options[:reflection].foreign_key, options)
    end

    # Display a selector with "new" button
    def referenced_association_field(association, options = {})
      return self.association(association, options) if options[:as] == :hidden

      options = referenced_association_input_options(association, options)
      html_options = options[:input_html].merge(options.slice(:as, :reflection))
      input_field(options[:reflection].foreign_key, html_options)
    end

    # Adds nested association support
    def nested_association(association, *args)
      options = args.extract_options!
      reflection = find_association_reflection(association)
      raise "Association #{association.inspect} not found" unless reflection

      if block_given?
        Ekylibre.deprecator.warn "Nested association don't take code block anymore. Use partial '#{association.to_s.singularize}_fields' instead."
      end
      # raise ArgumentError.new("Reflection #{reflection.name} must be a has_many") if reflection.macro != :has_many
      item = association.to_s.singularize
      partial = options[:partial] || item + '_fields'
      options[:locals] ||= {}
      html = simple_fields_for(association, options[:collection]) do |nested|
        @template.render(partial, options[:locals].merge(f: nested))
      end
      html_options = { id: "#{association}-field", class: "nested-#{association} nested-association" }
      if reflection.macro == :has_many
        unless options[:new].is_a?(FalseClass)
          html << @template.content_tag(:div, class: 'links') do
            @template.link_to_add_association(options[:button_label] || "labels.add_#{item}".t, self, association, 'data-turbo' => false, partial: partial, render_options: { locals: options[:locals] }, class: "nested-add add-#{item}")
          end
        end
        if options[:minimum]
          html_options[:data] ||= {}
          html_options[:data][:association_insertion_minimum] = options[:minimum]
        end
        if options[:maximum]
          html_options[:data] ||= {}
          html_options[:data][:association_insertion_maximum] = options[:maximum]
        end
        html_options[:data][:controller] = 'nested-limits' if options[:minimum] || options[:maximum]
      end
      @template.content_tag(:div, html, html_options)
    end

    def custom_fields
      return nil unless @object.customizable?

      custom_fields = @object.class.custom_fields
      return nil unless custom_fields.any?

      @template.content_tag(:div, class: 'custom-fields') do
        simple_fields_for(:custom_fields, @object.custom_fields_model) do |cff|
          custom_fields.map do |custom_field|
            options = { as: custom_field.nature.to_sym, required: custom_field.required?, label: custom_field.name }
            if custom_field.choice?
              options[:collection] = custom_field.choices.collect { |c| [c.name, c.value] }
            end

            if custom_field.nature.to_sym == :number
              options[:as] = :string
              options[:input_html] = { pattern: '[0-9]+([.][0-9]+)?' }
            end

            cff.input(custom_field.column_name, options)
          end.join.html_safe
        end
      end
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def get_custom_fields_errors(errors)
      errors.to_hash.transform_values(&:first)
            .select { |error| error.to_s.start_with?('custom_fields__')}
            .transform_keys { |key| key.to_s.gsub('custom_fields__', '').to_sym }
    end

    def attachments_field_set
      @template.field_set(:attachments) do
        attachments
      end
    end

    def attachments
      nested_association :attachments
    end

    def reading(options = {})
      indicator = Onoma::Indicator.find!(@object.indicator_name)
      @template.render(partial: 'backend/shared/reading_form', locals: { f: self, indicator: indicator, hidden: (options[:as] == :hidden), fixed_unit: options[:fixed_unit] || true })
    end

    def variant_quantifier_of(association, *args, &block)
      input("#{association}_quantifier", wrapper: :append) do
        variant_quantifier_of_field(association, *args, &block)
      end
    end

    def variant_quantifier_of_field(association, *args)
      options = args.extract_options!
      unless reflection = find_association_reflection(association)
        raise "Association #{association.inspect} not found"
      end

      indicator_column = options[:indicator_column] || "#{association}_indicator"
      unit_column = options[:unit_column] || "#{association}_unit"
      html_options = { data: { variant_quantifier: "#{@object.class.name.underscore}_#{reflection.foreign_key}" } }
      # Adds quantifier
      %i[population working_duration].each do |quantifier|
        html_options[:data]["quantifiers_#{quantifier}".to_sym] = true if options[quantifier]
      end
      # Specify scope
      html_options[:data][:use_closest] = options[:closest] if options[:closest]
      option_tags = nil
      if variant = @object.send(association)
        quantifier_id = "#{@object.send(indicator_column)}-#{@object.send(unit_column)}"
        option_tags = variant.unified_quantifiers(options.slice(:population, :working_duration)).map do |quantifier|
          # Please update app/views/backend/product_nature_variants/quantifiers view if you change something here
          attrs = { value: "#{quantifier[:indicator][:name]}-#{quantifier[:unit][:name]}", data: { indicator: quantifier[:indicator][:name], unit: quantifier[:unit][:name], unit_symbol: quantifier[:unit][:symbol] } }
          attrs[:selected] = true if attrs[:value] == quantifier_id
          @template.content_tag(:option, :unit_and_indicator.tl(indicator: quantifier[:indicator][:human_name], unit: quantifier[:unit][:human_name]), attrs)
        end.join.html_safe
      end
      html = @template.select_tag("#{association}_quantifier", option_tags, html_options)
      html << input_field(indicator_column, as: :hidden, class: 'quantifier-indicator')
      html << input_field(unit_column, as: :hidden, class: 'quantifier-unit')
      html
    end

    # Updates default input method
    def input(attribute_name, options = {}, &block)
      options[:input_html] ||= {}
      if options[:show]
        options[:input_html]['data-show'] = clean_targets(options.delete(:show))
      end
      if options[:hide]
        options[:input_html]['data-hide'] = clean_targets(options.delete(:hide))
      end
      if options[:input_html]['data-show'] || options[:input_html]['data-hide']
        data = (options[:input_html][:data] ||= {})
        data[:controller] = [data[:controller], 'visibility-toggle'].compact.join(' ')
      end
      unless options.key?(:disabled)
        if @object.is_a?(ActiveRecord::Base) && !@object.new_record? &&
          @object.class.readonly_attributes.include?(attribute_name.to_s)
          if options[:as] != :hidden
            options[:disabled] = true
            options[:include_hidden] = false
          end
        end
      end
      autocomplete = options[:autocomplete]
      if autocomplete
        autocomplete = {} if autocomplete.is_a?(TrueClass)
        autocomplete[:column] ||= attribute_name.to_s
        autocomplete[:action] ||= :autocomplete
        autocomplete[:format] ||= :json
        options[:input_html]['data-autocomplete'] = @template.url_for(autocomplete)
        data = (options[:input_html][:data] ||= {})
        data[:controller] = [data[:controller], 'autocomplete'].compact.join(' ')
      end
      filter = options[:filter]
      if filter
        data_filters = filter[:rules].map do |rule|
          data = {}
          data[:elements] = if rule.key? :elements
                              rule[:elements]
                            elsif rule.key?(:collection) && rule.key?(:key)
                              rule[:collection].group_by(&rule[:key].to_sym).map {|category, items| [category, items.map(&:name)]}.to_h
                            end
          data[:watch] = rule[:watch]
          data[:emptyBehavior] = rule[:empty_behavior] if rule.key? :empty_behavior
          data
        end
        options[:input_html]['data-filter-on-empty'] = filter[:on_empty].to_s if filter.key? :on_empty
        options[:input_html]['data-filter-rules'] = data_filters.to_json
        data = (options[:input_html][:data] ||= {})
        data[:controller] = [data[:controller], 'filtered-select'].compact.join(' ')
      end
      super(attribute_name, options, &block)
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def find_input(attribute_name, options = {}, &block)
      input = super

      if is_nomenclature_select?(attribute_name)
        input&.options&.fetch(:collection)&.sort_by!(&options.fetch(:label_method, :first))
      end

      input
    end

    def picture(attribute_name = :picture, options = {})
      format = options.delete(:format) || :thumb
      input(attribute_name, options) do
        html = file_field(attribute_name)
        if @object.send(attribute_name).attached?
          html << @template.content_tag(:div, @template.image_tag(@object.send(attribute_name).variant(format)), class: 'preview picture')
        end
        html
      end
    end

    def items_list(attribute_name, options = {})
      prefix = @lookup_model_names.first +
               @lookup_model_names[1..-1].collect { |x| "[#{x}]" }.join +
               "[#{attribute_name}][]"
      if options[:selection]
        selection = options[:selection]
      elsif options[:of]
        selection = []
        if options[:of].to_s =~ /\#/
          array = options[:of].to_s.split('#')
          selection = Onoma.find(array.first).property_natures[array.second].selection
        else
          selection = Onoma.find(options[:of]).selection
        end
      else
        raise 'Need selection'
      end
      selection -= Indicateable::DEPRECATED if attribute_name == :variable_indicators_list || attribute_name == :frozen_indicators_list
      list = @object.send(attribute_name) || []
      input(attribute_name, options) do
        @template.content_tag(:span, class: 'field-group symbol-list', data: { controller: 'items-list', action: 'mouseover->items-list#title' }) do
          selection.collect do |human_name, name|
            checked = list.include?(name.to_sym)
            @template.label_tag(nil, class: "nomenclature-item#{' checked' if checked}") do
              @template.check_box_tag(prefix, name, checked) +
                @template.content_tag(:span, human_name)
            end
          end.join.html_safe
        end
      end
    end

    def abilities_list(attribute_name = :abilities_list, options = {})
      prefix = @lookup_model_names.first +
               @lookup_model_names[1..-1].collect { |x| "[#{x}]" }.join +
               "[#{attribute_name}][]"
      input(attribute_name, options) do
        data_lists = {}
        @template.content_tag(:span, class: 'field-group abilities-list', data: { controller: 'abilities-list', action: 'click->abilities-list#add click->abilities-list#refresh keyup->abilities-list#refresh change->abilities-list#refresh' }) do
          abilities_for_select = Onoma::Ability.list.sort_by(&:human_name).map do |a|
            attrs = { value: a.name }
            if a.parameters
              a.parameters.each do |parameter|
                if parameter == :variety
                  data_lists[parameter] ||= Onoma::Variety.selection
                elsif parameter == :issue_nature
                  data_lists[parameter] ||= Onoma::IssueNature.selection
                else
                  raise "Unknown parameter type for an ability: #{parameter.inspect}"
                end
              end
              attrs[:data] = { ability_parameters: a.parameters.join(', ') }
            end
            @template.content_tag(:option, a.human_name, attrs)
          end.join.html_safe
          widget = @template.content_tag(:span, class: 'abilities') do
            if list = @object.send(attribute_name)
              list.collect do |a|
                ar = a.to_s.split(/[\(\,\s\)]+/).compact
                ability = Onoma::Ability[ar.shift]
                @template.content_tag(:div, data: { ability: ability.name }, class: :ability) do
                  html = @template.label_tag ability.human_name
                  html << @template.hidden_field_tag(prefix, a, class: 'ability-value')
                  ar.each_with_index do |p, index|
                    html << @template.select_tag(nil, @template.options_for_select(data_lists[ability.parameters[index]], p), data: { ability_parameter: index })
                  end
                  html << @template.link_to('#', data: { remove_closest: '.ability' }) do
                    @template.content_tag(:i)
                  end
                  html
                end
              end.join.html_safe
            end
          end
          attrs = {}
          widget << @template.select_tag('ability-creator', abilities_for_select, name: nil)
          widget << ' '.html_safe
          widget << @template.link_to(:add.tl, '#ability-creator', data: { add_ability: prefix })
          data_lists.each do |key, selection|
            widget << @template.content_tag(:datalist, @template.options_for_select(selection), data: { ability_parameter_list: key })
          end
          widget
        end
      end
    end

    def shape(attribute_name = :shape, options = {})
      geometry(attribute_name, options)
    end

    def polygon(attribute_name, options = {})
      geometry(attribute_name, options)
    end

    def linestring(attribute_name, options = {})
      geometry(attribute_name, options.merge(draw: { polygon: false, polyline: true }))
    end

    def geometry(attribute_name, options = {})
      editor = options[:editor] || {}
      editor[:controls] ||= {}
      editor[:controls][:draw] ||= {}
      editor[:controls][:draw][:draw] = options[:draw] || {}
      editor[:controls][:importers] ||= { formats: %i[kml], title: :import.tl, okText: :import.tl, cancelText: :close.tl }
      editor[:controls][:importers][:content] ||= @template.importer_form(editor[:controls][:importers][:formats])

      editor[:withoutLabel] = true

      geom = @object.send(attribute_name)
      if geom.present?
        geometry = Geo.new_geometry(geom)
        editor[:edit] = geometry.to_json_object
        editor[:view] = { center: geometry.centroid, zoom: 16 }
      else
        if sibling = @object.class.where("#{attribute_name} IS NOT NULL").first
          editor[:view] = { center: Geo.new_geometry(sibling.send(attribute_name)).centroid }
        elsif zone = CultivableZone.first
          editor[:view] = { center: zone.shape_centroid }
        end
      end
      show = options.delete(:show)
      if show != false
        if show.is_a?(Hash) && show.key?(:series)
          editor[:show] = show
        end
        editor[:useFeatures] = true
      end
      editor[:back] ||= MapLayer.available_backgrounds.collect(&:to_json_object)
      editor[:overlays] ||= MapLayer.available_overlays.collect(&:to_json_object)

      no_map = options.delete(:no_map)
      map_options = {}
      map_options = { input_html: { data: { map_editor: editor, controller: stimulus_controllers(options.dig(:input_html, :data, :controller), 'map-editor') } } } unless no_map
      input(attribute_name, options.deep_merge(map_options))
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def shape_field(attribute_name = :shape, options = {})
      raise @object.send(attribute_name)
      geometry = Geo.new_geometry(@object.send(attribute_name) || Geo.empty_geometry)
      options[:input_html] ||= {}
      options[:input_html][:data] ||= {}
      options[:input_html][:data][:map_editor] ||= {}
      options[:input_html][:data][:map_editor] ||= {}
      options[:input_html][:data][:map_editor][:back] ||= MapLayer.available_backgrounds.collect(&:to_json_object)
      options[:input_html][:data][:map_editor][:overlays] ||= MapLayer.available_overlays.collect(&:to_json_object)

      # return self.input(attribute_name, options.merge(input_html: {data: {spatial: geometry.to_json_object}}))
      input_field(attribute_name, options.merge(input_html: { data: { map_editor: { edit: geometry.to_json_object }, controller: stimulus_controllers(options.dig(:input_html, :data, :controller), 'map-editor') } }))
    end

    def geolocation(attribute_name = :geolocation, options = {})
      point(attribute_name, options)
    end

    def geolocation_field(attribute_name = :geolocation, options = {})
      point_field(attribute_name, options)
    end

    def point(attribute_name, options = {})
      marker = {}
      if geom = @object.send(attribute_name)
        marker[:marker] = Geo.new_geometry(geom).to_json_object['coordinates'].reverse
        marker[:view] = { center: marker[:marker] }
      else
        siblings = @object.class.where("#{attribute_name} IS NOT NULL").order(id: :desc)
        if siblings.any?
          sibling_point = siblings.first.send(attribute_name).to_rgeo
          marker[:view] = { center: [sibling_point.lat, sibling_point.lon] }
        elsif zone = CultivableZone.first
          marker[:view] = { center: zone.shape_centroid }
        end
        marker[:marker] = marker[:view][:center] if marker[:view]
      end
      marker[:background] ||= MapLayer.available_backgrounds.collect(&:to_json_object)
      input(attribute_name, options.merge(input_html: { data: { map_marker: marker, controller: stimulus_controllers(options.dig(:input_html, :data, :controller), 'map-marker') } }))
    end

    def point_field(attribute_name, options = {})
      marker = {}
      if geom = @object.send(attribute_name)
        coordinates = Geo.new_geometry(geom).to_json_object['coordinates']
        marker[:marker] = coordinates.reverse if coordinates
        marker[:view] = { center: marker[:marker] }
      else
        if sibling = @object.class.where("#{attribute_name} IS NOT NULL").first
          marker[:view] = { center: Geo.new_geometry(sibling.send(attribute_name)).centroid }
        elsif zone = CultivableZone.first
          marker[:view] = { center: zone.shape_centroid }
        end
        marker[:marker] = marker[:view][:center] if marker[:view]
      end
      marker[:background] ||= MapLayer.available_backgrounds.collect(&:to_json_object).first
      marker[:background] &&= MapLayer.default_background.to_json_object
      input_field(attribute_name, options.merge(data: { map_marker: marker, controller: stimulus_controllers(options.dig(:data, :controller), 'map-marker') }))
    end

    def money(attribute_name, *args)
      options = args.extract_options!
      currency_attribute_name = args.shift || options[:currency_attribute] || :currency
      input(attribute_name, options.merge(wrapper: :append)) do
        html = input_field(attribute_name)
        html << input_field(currency_attribute_name, collection: Onoma::Currency.items.values.collect { |c| [c.human_name, c.name.to_s] }.sort)
        html
      end
    end

    def datetime_range(*args)
      options = args.extract_options!
      start_attribute_name = args.shift || :started_at
      stop_attribute_name = args.shift || :stopped_at
      attribute_name = args.shift || options[:name] || :period
      input(attribute_name, options.merge(wrapper: :append)) do
        @template.content_tag(:span, :from.tl, class: 'input-group-text') +
          input_field(start_attribute_name, options[:start_input_html] || options[:input_html]) +
          @template.content_tag(:span, :to.tl, class: 'input-group-text') +
          input_field(stop_attribute_name, options[:stop_input_html] || options[:input_html])
      end
    end

    def date_range(start_attribute_name = :started_on, stop_attribute_name = :stopped_on, *args)
      options = args.extract_options!
      attribute_name = args.shift || options[:name] || :period
      start_label = args.shift || options[:start_label] || :from
      stop_label = args.shift || options[:stop_label] || :to
      input(attribute_name, options.merge(wrapper: :append)) do
        @template.content_tag(:span, start_label.tl, class: 'input-group-text') +
          input(start_attribute_name, options.merge(wrapper: :simplest)) +
          @template.content_tag(:span, stop_label.tl, class: 'input-group-text') +
          input(stop_attribute_name, options.merge(wrapper: :simplest))
      end
    end

    def delta_field(value_attribute, delta_attribute, unit_name_attribute, unit_values, *args)
      options = args.extract_options!
      attribute_name = args.shift || options[:name]

      input(attribute_name, options.merge(wrapper: :append)) do
        input(value_attribute, wrapper: :simplest) +
          @template.content_tag(:span, :delta.tl, class: 'input-group-text') +
          input(delta_attribute, wrapper: :simplest) +
          unit_field(unit_name_attribute, unit_values, args)
      end
    end

    # Load a partial
    def subset(name, options = {}, &block)
      options[:id] ||= name
      if options[:depend_on]
        options['data-depend-on'] = options.delete(:depend_on)
      end
      if block_given?
        return @template.content_tag(:div, capture(&block), options)
      else
        return @template.content_tag(:div, @template.render(partial: "#{name}_form", locals: { f: self, object: @object }), options)
      end
    end

    def backend_fields_for(*args, &block)
      options = args.extract_options!
      options[:wrapper] = self.options[:wrapper] if options[:wrapper].nil?
      options[:defaults] ||= self.options[:defaults]

      options[:builder] ||= if self.class < ActionView::Helpers::FormBuilder
                              self.class
                            else
                              Backend::FormBuilder
                            end
      fields_for(*(args << options), &block)
    end

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def product_form
      model = object.class
      until @template.lookup_context.exists?("backend/#{model.name.tableize}/form", [], true)
        model = model.superclass
        break if model == ActiveRecord::Base || model == ApplicationRecord
      end
      @template.render "backend/#{model.name.tableize}/form", f: self
    end

    # Build a frame for all product _forms
    def product_form_frame(options = {}, &block)
      html = ''.html_safe
      variant = @object.variant
      unless variant
        variant_id = @template.params[:variant_id]
        variant = ProductNatureVariant.where(id: variant_id.to_i).first if variant_id
      end

      full_name = nil
      if @template.params[:person_id]
        person = Entity.find(@template.params[:person_id])
        if person
          @object.born_at ||= person.born_at
          full_name = Entity.find(@template.params[:person_id]).full_name
        end
      end

      options[:input_html] ||= {}
      options[:input_html][:class] ||= ''

      if variant
        @object.nature ||= variant.nature
        whole_indicators = variant.whole_indicators
        # Add product type selector
        form = @template.field_set options[:input_html] do
          fs = input(:variant_id, value: variant.id, as: :hidden)
          # Add name
          fs << (full_name.nil? ? input(:name) : input(:name, input_html: { value: full_name }))
          # Add work number
          fs << input(:work_number) unless options[:work_number].is_a?(FalseClass)
          # Add variant selector
          fs << variety(scope: variant)

          if %w[Matter Equipment].include?(self.object.class.name)
            fs << input(:born_at, hint: "define_born_at_for_#{self.object.class.name.downcase}".tl)
          else
            fs << input(:born_at)
          end

          fs << input(:dead_at)

          fs << nested_association(:labellings)

          # error message for indicators
          if Rails.env.development?
            fs << @object.errors.inspect if @object.errors.any?
          end

          # Adds owner fields
          if @object.initializeable?
            fs << @template.render(partial: 'backend/shared/initial_values_form', locals: { f: self })
          end

          # Add custom fields
          fs << custom_fields

          fs << attachments

          fs
        end
        html << form

        # Add form body
        html += if block_given?
                  @template.capture(&block)
                else
                  @template.render(partial: 'backend/shared/default_product_form', locals: { f: self })
                end

        # Add first indicators
        indicators = variant.variable_indicators.delete_if do |i|
          whole_indicators.include?(i) || %i[geolocation shape].include?(i.name.to_sym)
        end
        if object.new_record? && indicators.any?

          if @object.readings.empty?
            indicators.each do |indicator|
              @object.readings.build(indicator_name: indicator.name)
            end
          end

          html << @template.field_set(:indicators) do
            fs = ''.html_safe
            readings_without_shape = @object.readings.reject do |reading|
              # Based on L551 delete_if block
              indicator = reading.indicator_name
              whole_indicators.include?(indicator) ||
                %i[geolocation shape].include?(indicator.to_sym)
            end
            readings_without_shape.each do |reading|
              # error message for indicators
              if Rails.env.development?
                fs << reading.errors.inspect if reading.errors.any?
              end
              fs << backend_fields_for(:readings, reading) do |indfi|
                indfi.input(:product_id, as: :hidden) + indfi.reading
              end
            end
            fs
          end
        end

      else
        clear_actions!
        variants = ProductNatureVariant.of_variety(@object.class.name.underscore)
        if variants.any?
          html << @template.field_set(:choose_a_type_of_product) do
            #           buttons = ''.html_safe
            #           for variant in ProductNatureVariant.of_variety(@object.class.name.underscore)
            #             buttons << @template.link_to(variant.name, { action: :new, variant_id: variant.id }, class: 'btn')
            #           end
            #           buttons
            choices = {}
            choices[:action] ||= :unroll
            choices[:controller] ||= :product_nature_variants

            new_url = {}
            new_url[:controller] ||= @object.class.name.underscore.pluralize.downcase
            new_url[:action] ||= :new

            choices[:scope] = { of_variety: @object.class.name.underscore.to_sym, active: true } if @object.class.name.present?

            input_id = :variant_id

            html_options = {}
            html_options[:data] ||= {}
            @template.content_tag(:div, class: 'field-group') do
              @template.content_tag(:label, Product.human_attribute_name(:variant), class: 'form-label') +
                @template.content_tag(:div, class: 'field-controls') do
                  input_field(:variant, html_options.deep_merge(as: :string, id: input_id, data: { selector: @template.url_for(choices), redirect_on_change_url: @template.url_for(new_url) }))
                end
            end
          end
        end

      end

      html
    end

    def variety(options = {})
      scope = options[:scope]
      varieties = Onoma::Variety.selection(scope ? scope.variety : nil)
      child_scope = options[:child_scope]
      if child_scope
        varieties.keep_if { |(_l, n)| child_scope.all? { |c| c.variety? && Onoma::Variety.find(c.variety) <= n } }
      end
      @object.variety ||= scope.variety if scope
      if options[:derivative_of] || (scope && scope.derivative_of)
        derivatives = Onoma::Variety.selection(scope ? scope.derivative_of : nil)
        @object.derivative_of ||= scope.derivative_of if scope
        if child_scope
          derivatives.keep_if { |(_l, n)| child_scope.all? { |c| c.derivative_of? && Onoma::Variety.find(c.derivative_of) <= n } }
        end
      end
      if !derivatives.nil? && derivatives.any?
        return input(:variety, wrapper: :append, class: :inline) do
          field = ('<span class="input-group-text">' <<
              ERB::Util.h(:x_of_y.tl(x: '{@@@@VARIETY@@@@}', y: '{@@@@DERIVATIVE@@@@}')) <<
              '</span>')
          field.gsub!('{@@', '</span>')
          field.gsub!('@@}', '<span class="input-group-text">')
          field.gsub!('<span class="input-group-text"></span>', '')
          field.gsub!('@@VARIETY@@', input_field(:variety, as: :select, collection: varieties))
          field.gsub!('@@DERIVATIVE@@', input(:derivative_of, as: :select, collection: derivatives, wrapper: :nested))
          field.html_safe
        end
      else
        return input(:variety, collection: varieties)
      end
    end

    def access_control_list(name = :rights)
      prefix = @lookup_model_names.first + @lookup_model_names[1..-1].collect { |x| "[#{x}]" }.join
      html = ''.html_safe
      reference = (@object.send(name) || {}).with_indifferent_access
      Ekylibre::Access.resources_by_category.each do |category, resources|
        data = ''.html_safe
        resources.sort { |a, b| Ekylibre::Access.human_resource_name(a.first).ascii <=> Ekylibre::Access.human_resource_name(b.first).ascii }.each do |resource, rights|
          resource_reference = reference.include?(resource.to_s) ? reference[resource.to_s] : []
          attributes = { class: "form-label" }
          data << @template.content_tag(:div, class: 'field-group booleans') do
            @template.content_tag(:label, attributes) do
              Ekylibre::Access.human_resource_name(resource)
            end +
              @template.content_tag(:div, class: 'field-controls') do
                rights.collect do |interaction, right|
                  checked = resource_reference.include?(interaction.to_s)
                  attributes = { class: "chk-access chk-access-#{interaction}", data: { access: "#{interaction}-#{resource}", controller: 'access', action: 'click->access#toggle change->access#toggle' } }
                  if right.dependencies
                    attributes[:data][:need_accesses] = right.dependencies.join(' ')
                  end
                  attributes[:class] << ' active' if checked
                  @template.content_tag(:label, attributes) do
                    @template.check_box_tag("#{prefix}[#{name}][#{resource}][]", interaction, checked) +
                      ERB::Util.h(Ekylibre::Access.human_interaction_name(interaction).strip)
                  end
                end.join.html_safe
              end
          end
        end
        if data.include? 'active'
          html << @template.field_set(category.to_sym, collapsed: true, subfieldset: true, class: 'active') do
            data
          end
        else
          html << @template.field_set(category.to_sym, collapsed: true, subfieldset: true) do
            data
          end
        end
      end
      html
    end

    def fields(partial = 'form', options = {})
      @template.content_tag(:div, base_form_error_tags + @template.render(partial, f: self), class: "form-fields #{options[:class]}")
    end

    def yes_no_radio(attribute_name, options = {})
      input(attribute_name, options.merge(as: :radio_buttons, collection: [[::I18n.t('boolean.polar.true_class'), true], [I18n.t('boolean.polar.false_class'), false]]))
    end

    def actions
      return nil unless @actions.any?

      @template.form_actions do
        html = ''.html_safe
        @actions.each do |action|
          html += if action[:type] == :block
                    action[:content].html_safe
                  else
                    @template.send(action[:type], *action[:args])
                  end
          html += ' '.html_safe
        end
        html
      end
    end

    def add(type = :block, *args, &block)
      @actions ||= []
      if type == :block
        @actions << { type: type, content: @template.capture(&block) }
      else
        type = { submit: :submit_tag, link: :link_to }[type] || type
        @actions << { type: type, args: args }
      end
      true
    end

    def clear_actions!
      @actions = []
    end

    protected

      def clean_targets(targets)
        if targets.is_a?(String)
          return targets
        elsif targets.is_a?(Symbol)
          return "##{targets}"
        elsif targets.is_a?(Array)
          return targets.collect { |t| clean_targets(t) }.join(', ')
        else
          return targets.to_json
        end

        targets
      end

      # Compute all needed options for referenced_association
      def referenced_association_input_options(association, options = {})
        options = options.dup
        reflection = find_association_reflection(association)
        raise "Association #{association.inspect} not found" unless reflection
        if reflection.macro != :belongs_to
          raise ArgumentError.new("Reflection #{reflection.name} must be a belongs_to")
        end

        choices = options.delete(:source) || {}
        choices = { scope: choices } if choices.is_a?(Symbol)
        choices[:action] ||= :unroll
        choices[:controller] ||= options.delete(:controller) || reflection.class_name.underscore.pluralize

        model = @object.class

        options[:input_html] ||= {}
        options[:input_html][:data] ||= {}
        options[:input_html][:data][:use_closest] = options[:closest] if options[:closest]
        options[:input_html][:data][:selector] = @template.url_for(choices)
        unless options[:new].is_a?(FalseClass)
          new_url = options[:new].is_a?(Hash) ? options[:new] : {}
          new_url[:controller] ||= choices[:controller]
          new_url[:action] ||= :new
          options[:input_html][:data][:selector_new_item] = @template.url_for(new_url)
        end
        # options[:input_html][:data][:value_parameter_name] = options[:value_parameter_name] || reflection.foreign_key
        options[:input_html][:data][:selector_id] = model.name.underscore + '_' + reflection.foreign_key.to_s
        options[:as] = :string
        options[:reflection] = reflection
        options
      end

      def unit_field(unit_name_attribute, units_values, *_args)
        if units_values.is_a?(Array)
          return input(unit_name_attribute, collection: units_values, include_blank: false, wrapper: :simplest)
        end

        @template.content_tag(:span, units_values.tl, class: 'input-group-text')
      end

    private

      # Value of data-controller with the given Stimulus controllers added
      def stimulus_controllers(*controllers)
        controllers.flat_map { |names| names.to_s.split }.uniq.join(' ')
      end

      def is_nomenclature_select?(attribute_name)
        @object.class.respond_to?(:nomenclature_reflections) && @object.class.nomenclature_reflections.key?(attribute_name)
      end

      def base_form_error_tags
        @template.resource.errors.messages.fetch(:base, []).map { |error_message| @template.flash_message_tag :error, error_message }.join.html_safe
      end
  end
end

# This hack permits to change default presentation of the DateTime input
module SimpleForm
  module Inputs
    class DateTimeInput
      def input_html_options
        value = object.send(attribute_name)
        # format = @options[:format] || :default
        # unless format.is_a?(Symbol)
        #   raise ArgumentError, "Option :format must be a Symbol referencing a translation 'date.formats.<format>'"
        # end
        # if localized_value = value
        #   localized_value = localized_value.l(format: format)
        # end
        # format = I18n.translate("#{input_type == :datetime ? :time : input_type}.formats.#{format}")
        # # format = I18n.translate("time.formats.#{format}")
        # Formize::DATE_FORMAT_TOKENS.each{|js, rb| format.gsub!(rb, js)}
        # Formize::TIME_FORMAT_TOKENS.each{|js, rb| format.gsub!(rb, js)}
        options = {
          # data: {
          #   format: format,
          #   human_value: localized_value
          # },
          lang: 'i18n.iso2'.t,
          value: value.blank? ? nil : value.l(format: "%Y-%m-%d#{' %H:%M' if input_type == :datetime}"),
          type: input_type,
          size: @options.delete(:size) || (input_type == :date ? 10 : 16)
        }
        super.merge options
      end

      def label_target
        super
      end

      def input(_wrapper_options = nil)
        @builder.text_field(attribute_name, input_html_options)
        # @builder.send("#{input_type}_field", attribute_name, input_html_options)
      end
    end
  end
end
