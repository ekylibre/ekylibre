module Map
  module BaseHelper

    # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
    def map_config(options = {})
      {
        controls: {
          zoom: true,
          home: false,
          layers: true
        },
        box: {
          width: '100%',
          height: '100%'
        },
        backgrounds: backgrounds,
        defaultCenter: {
          lat: 46.74738913515841,
          lng: 2.493896484375
        }
      }.merge(options.compact)
    end

    def backgrounds
      MapLayer.available_backgrounds.map { |e| e.attributes.transform_keys { |k| k.camelize(:lower) } }
    end
  end
end
