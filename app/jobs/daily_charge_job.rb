# NOTE: not used by the core application (audit of the Rails 8.1 upgrade).
# Kept because a plugin may use it (probably the planning plugin): remove it if none does.
class DailyChargeJob < ApplicationJob
  queue_as :default

  def perform(activity_production)
    iterator = TechnicalItineraries::DailyChargesCreationInteractor
                 .call({ activity_production: activity_production })

    puts "Daily charges created with success" if iterator.success?
    puts "Daily charges job failed!" if iterator.fail?
  end
end
