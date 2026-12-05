Rails.application.routes.draw do
  # The priority is based upon order of creation: first created -> highest priority.
  # Parts of the routes are in config/routes/*.rb (draw).

  get '/health', to: proc { [200, { 'content-type' => 'text/plain' }, ['ok']] }

  draw :admin

  draw :concerns

  # No namespace because authentication is for all sides
  devise_for :users, path: '',
                     module: :authentication,
                     skip: %i[invitations registrations],
                     path_names: {
                       sign_in: 'sign-in',
                       sign_out: 'sign-out',
                       sign_up: 'sign-up'
                     }
  as :user do
    # Invitations
    get 'invitation/accept' => 'authentication/invitations#edit', as: :accept_user_invitation
    put 'invitation' => 'authentication/invitations#update', as: :user_invitation
    patch 'invitation' => 'authentication/invitations#update'

    # Registrations
    get 'signup' => 'authentication/registrations#new', as: :new_user_registration
    post 'signup' => 'authentication/registrations#create', as: :user_registration
  end

  draw :api

  # Streams shared agricultural pictures (variety/production icons) stored
  # as BYTEA in the lexicon schema. Replaces filesystem assets under
  # app/assets/images/{varieties,productions,activity_families}.
  get 'lexicon/pictures/:picture_domain/:name', to: 'lexicon_pictures#show',
                                        as: :lexicon_picture,
                                        constraints: { name: %r{[^/]+} }

  draw :backend

  constraints subdomain: '' do
    root to: 'landing#show', as: :landing_root
  end

  root to: 'public#index'
  mount ActionCable.server, at: '/cable'
end
