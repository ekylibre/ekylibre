# No '-' in API paths for now, only '_'
namespace :api do
  namespace :v1, defaults: { format: 'json' } do
    resources :tokens, only: %i[create destroy]
    resources :contacts, only: [:index] do
      match 'picture(/:style)', via: :get, action: :picture, as: :picture
    end
    resources :crumbs, only: %i[index create]
    resources :interventions, only: %i[index create]
    resources :intervention_participations, only: [:create]
    resources :intervention_targets, only: [:show]
    resources :issues, only: %i[index create]
    resources :plant_density_abaci, only: %i[index show]
    resources :plant_countings, only: %i[create]
    get 'products(/:product_type)', to: 'products#index', as: :products
    resources :variants, only: %i[index]
    resources :plants, only: %i[index]
    get 'profile', to: 'users#show'
    namespace :lexicon do
      resources :registered_phytosanitary_cropsets, only: %i[index create]
      resources :registered_phytosanitary_risks, only: %i[index create]
      resources :registered_phytosanitary_usages, only: %i[index create]
      resources :registered_phytosanitary_products, only: %i[index create]
    end
  end

  namespace :v2, defaults: { format: 'json' } do
    resources :cultivable_zones, only: %i[index create update], param: :uuid
    get 'farm_profiles/:harvest_year', to: 'farm_profiles#show'
    get 'farm_accountancy/:harvest_year', to: 'farm_accountancy#show'
    resources :tokens, only: %i[create destroy]
    resources :interventions, only: %i[index create update]
    resources :intervention_records, only: :index
    resources :activity_productions, only: :index
    resources :input_totals, only: :index
    get 'products(/:product_type)', to: 'products#index', as: :products
    resources :variants, only: %i[index]
    resources :procedures, only: %i[index show], constraints: { id: /[^\/]+/ }
    get 'profile', to: 'users#show'
    put 'profile', to: 'users#update'
    get 'users/me', to: 'users#me'
    namespace :lexicon do
      resources :registered_phytosanitary_cropsets, only: %i[index create]
      resources :registered_phytosanitary_risks, only: %i[index create]
      resources :registered_phytosanitary_usages, only: %i[index create]
      resources :registered_phytosanitary_products, only: %i[index create]
    end
  end
end

namespace :iot, path: 'iot/v1' do
  resources :analyses, only: [:create], path: 'a'
end
