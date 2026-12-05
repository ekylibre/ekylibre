# Tenant management (HTTP Basic, no tenant context)
namespace :admin do
  resources :tenants, only: [:index, :new, :create, :destroy] do
    collection do
      get    :create_status
      delete :clear_create_status
    end
    member do
      post :dump
      get  :dump_status
      get  :dump_download
    end
  end
  post 'demo/load', to: 'demo#load_demo', as: :demo_load
  get  'demo/status', to: 'demo#status', as: :demo_status
  post 'restore',        to: 'restore#create',  as: :restore
  get  'restore/status', to: 'restore#status',  as: :restore_status
  get    'lexicon/available', to: 'lexicon#available', as: :lexicon_available
  get    'lexicon/status',    to: 'lexicon#status',    as: :lexicon_status
  post   'lexicon/download',  to: 'lexicon#download',  as: :lexicon_download
  post   'lexicon/activate',  to: 'lexicon#activate',  as: :lexicon_activate
  delete 'lexicon/remove',    to: 'lexicon#remove',    as: :lexicon_remove
  root to: 'tenants#index'
end
