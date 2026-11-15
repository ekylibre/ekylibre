module NomenHelper
  AVATARS_INDEX = Rails.root.join('db', 'nomenclatures', 'avatars.yml').freeze
  AVATARS = (AVATARS_INDEX.exist? ? YAML.safe_load_file(AVATARS_INDEX, permitted_classes: [Date, Time, Symbol], aliases: true) : {}).freeze

  COLORS_INDEX = Rails.root.join('db', 'nomenclatures', 'colors.yml').freeze
  COLORS = (COLORS_INDEX.exist? ? YAML.safe_load_file(COLORS_INDEX, permitted_classes: [Date, Time, Symbol], aliases: true) : {}).freeze

  def item_avatar_path(item, nature, reference_name = nil)
    nomenclature = AVATARS[nature]
    return nil unless nomenclature

    nomenclature[reference_name] || item.rise { |i| nomenclature[i.name] }
  end

  def activity_avatar_path(activity)
    variety = Onoma::Variety.find(activity.cultivation_variety)
    activity_family = Onoma::ActivityFamily.find(activity.family)

    path =  if variety && activity.reference_name
              item_avatar_path(variety, variety.nomenclature.table_name, activity.reference_name)
            else
              item_avatar_path(activity_family, 'productions', activity.reference_name)
            end

    path ||= item_avatar_path(activity_family, activity_family.nomenclature.table_name)
    path
  end

  def item_color(item)
    nomenclature = COLORS[item.nomenclature.table_name]
    return nil unless nomenclature

    item.rise { |i| nomenclature[i.name] }
  end

  # NOTE: no caller in the core application (Rails 8.1 upgrade audit): kept as a plugin may use it.
  def variety_color(activity)
    if (variety = Onoma::Variety.find(activity.cultivation_variety))
      path = item_color(variety)
    end
    path ||= item_color Onoma::ActivityFamily.find(activity.family)
    path
  end
end
