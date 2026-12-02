# Be sure to restart your server when you modify this file.
Rails.application.configure do
  # Version of your assets, change this if you want to expire all your assets.
  config.assets.version = '1.0'

  # Font Awesome fonts (see config/initializers/dartsass.rb)
  config.assets.paths << File.join(Gem.loaded_specs['font-awesome-sass'].full_gem_path, 'assets', 'fonts')
  # Agric icon font (app/themes/tekyla/stylesheets/fonts.scss)
  config.assets.paths << File.join(Gem.loaded_specs['agric'].full_gem_path, 'app', 'assets', 'fonts')
end
