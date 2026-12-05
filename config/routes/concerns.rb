# Concerns shared by the resources of the backend and the API
concern :unroll do
  # get "unroll/:scope", action: :unroll, on: :collection
  get :unroll, on: :collection
end

concern :picture do
  match 'picture(/:style)', via: :get, action: :picture, as: :picture, on: :member
end

concern :list do
  get :list, on: :collection
end

concern :autocomplete do
  get 'complete/:column', on: :collection, action: :autocomplete, as: :autocomplete
end

concern :many do
  collection do
    get 'edit', action: :edit_many, as: :edit
    patch '', action: :update_many
  end
end

concern :incorporate do
  collection do
    get :pick
    post :incorporate
  end
end

concern :products do
  concerns :list, :unroll, :picture
  member do
    get :list_carried_linkages
    get :list_carrier_linkages
    get :list_contained_products
    get :list_fixed_assets
    get :list_groups
    get :list_inspections
    get :list_interventions
    get :list_intervention_product_parameters
    get :list_issues
    get :list_readings
    get :list_trackings
    get :list_members
    get :list_shipment_items
    get :list_reception_items
    get :list_storage_reception_items
    get :list_storage_shipment_items
    get :list_places
    get :take
  end
end

concern :affairs do
  concerns :unroll
  member do
    get :select
    post :attach
    delete :detach
    delete :detach_gaps
    post :finish
  end
end
