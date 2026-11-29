# Use this setup block to configure all options available in SimpleForm.
SimpleForm.setup do |config|
  config.wrappers :bootstrap, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |ba|
      ba.use :input, error_class: 'is-invalid'
      ba.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
      ba.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
    end
  end

  config.wrappers :vertical, tag: 'div', class: 'field-group vertical', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |ba|
      ba.use :input, error_class: 'is-invalid'
      ba.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
      ba.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
    end
  end

  config.wrappers :top_hint, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |ba|
      ba.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
      ba.use :input, error_class: 'is-invalid'
      ba.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    end
  end

  config.wrappers :middle_hint, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |ba|
      ba.wrapper tag: :div, class: :input_information do |info|
        info.use :input, error_class: 'is-invalid'
        info.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
      end
      ba.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    end
  end

  config.wrappers :prepend, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |input|
      input.wrapper tag: 'div', class: 'input-group' do |prepend|
        prepend.use :input, error_class: 'is-invalid'
      end
      input.use :hint,  wrap_with: { tag: 'span', class: 'form-text' }
      input.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    end
  end

  config.wrappers :append, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |input|
      input.wrapper tag: 'div', class: 'input-group' do |append|
        append.use :input, error_class: 'is-invalid'
      end
      input.use :hint,  wrap_with: { tag: 'span', class: 'form-text' }
      input.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    end
  end

  config.wrappers :conditionning_append, tag: 'div', class: 'field-group conditionning-flex', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |input|
      input.wrapper tag: 'div', class: 'input-group' do |append|
        append.use :input, error_class: 'is-invalid'
      end
      input.use :hint,  wrap_with: { tag: 'span', class: 'form-text' }
      input.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    end
  end

  config.wrappers :nested, tag: 'span', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :input, error_class: 'is-invalid'
    b.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    b.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
  end

  config.wrappers :simplest, tag: false do |b|
    b.use :html5
    b.use :placeholder
    b.use :input, error_class: 'is-invalid'
    b.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    b.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
  end

  config.wrappers :nested_append, tag: 'span', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.wrapper tag: 'span', class: 'input-group' do |append|
      append.use :input, error_class: 'is-invalid'
    end
    b.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    b.use :hint,  wrap_with: { tag: 'p', class: 'form-text' }
  end

  # Wrappers using the Bootstrap 5 form classes (form-label, input-group,
  # input-group-text, form-text, invalid-feedback, is-invalid), styled by the
  # theme; field-group and field-controls are the field and input containers.
  config.default_wrapper = :bootstrap
end
