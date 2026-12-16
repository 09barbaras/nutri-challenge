Rails.application.routes.draw do
  # API docs: Swagger UI and the OpenAPI file, development only (see rswag gems in the Gemfile)
  if Rails.env.development?
    mount Rswag::Ui::Engine => "/api-docs"
    mount Rswag::Api::Engine => "/api-docs"
  end

  namespace :api do
    namespace :v1 do
      get "health", to: "health#show"
      get "nutritionists", to: "nutritionists#index"
      get "nutritionists/picker", to: "nutritionists/picker#index"
      post "appointment_requests", to: "appointment_requests#create"
      # The signed-in nutritionist's side (X-Nutritionist-Id, see CurrentNutritionist).
      get "appointment_requests", to: "nutritionists/appointment_requests#index"
      patch "appointment_requests/:id/reject", to: "nutritionists/appointment_requests#reject"
      patch "appointment_requests/:id/accept", to: "nutritionists/appointment_requests#accept"
    end
  end

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  # Defines the root path route ("/")
  # root "posts#index"
end
