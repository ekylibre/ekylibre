module ActiveSupport
  class Duration
    # 3.hours.in_full(:minute) => 180
    def in_full(unit)
      to_i / PARTS_IN_SECONDS[unit.to_s.pluralize.to_sym]
    end

    # ISO 8601 serializer of ActiveSupport 6.0: negative durations keep a
    # leading sign (-PT2H) where ActiveSupport 6.1+ signs each part (PT-2H)
    class ISO8601Serializer # :nodoc:
      def initialize(duration, precision: nil)
        @duration = duration
        @precision = precision
      end

      # Builds and returns output string.
      def serialize
        parts, sign = normalize
        return 'PT0S' if parts.empty?

        output = +'P'
        output << "#{parts[:years]}Y" if parts.key?(:years)
        output << "#{parts[:months]}M" if parts.key?(:months)
        output << "#{parts[:days]}D" if parts.key?(:days)
        output << "#{parts[:weeks]}W" if parts.key?(:weeks)
        time = +''
        time << "#{parts[:hours]}H" if parts.key?(:hours)
        time << "#{parts[:minutes]}M" if parts.key?(:minutes)
        if parts.key?(:seconds)
          time << "#{format(@precision ? "%0.0#{@precision}f" : '%g', parts[:seconds])}S"
        end
        output << "T#{time}" unless time.empty?
        "#{sign}#{output}"
      end

      private

        # Return pair of duration's parts and whole duration sign.
        # Parts are summarized (as they can become repetitive due to addition, etc).
        # Zero parts are removed as not significant.
        # If all parts are negative it will negate all of them and return minus as a sign.
        def normalize
          parts = @duration.parts.each_with_object(Hash.new(0)) do |(k, v), p|
            p[k] += v unless v.zero?
          end

          # Convert weeks to days and remove weeks if mixed with date parts
          if week_mixed_with_date?(parts)
            parts[:days] += parts.delete(:weeks) * SECONDS_PER_WEEK / SECONDS_PER_DAY
          end

          # If all parts are negative - let's make a negative duration
          sign = ''
          if parts.values.all?(&:negative?)
            sign = '-'
            parts.transform_values!(&:-@)
          end
          [parts, sign]
        end

        def week_mixed_with_date?(parts)
          parts.key?(:weeks) && parts.keys.intersect?(DATE_COMPONENTS)
        end
    end
  end
end
