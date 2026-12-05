class ::Array
  def jsonize_keys
    map do |v|
      v.respond_to?(:jsonize_keys) ? v.jsonize_keys : v
    end
  end
end
