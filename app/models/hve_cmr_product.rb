# Tenant-local snapshot of the official CMR phytosanitary products
# list published every year by the ministry. Used by HVE criterion 5.1:
# any application of a CMR1 product without an explicit derogation
# invalidates the entire audit; CMR2 applications are scored against a
# threshold.
#
# Updated annually via `rake hve:reference:load`.
class HveCmrProduct < ApplicationRecord
  CLASSES = %w[CMR1 CMR2].freeze
  # Year of the list shipped with the HVE3 v4.4 data (2025 snapshot). The
  # ekylibre-hve plugin may set another one (EkylibreHve::CMR_SNAPSHOT_YEAR)
  DEFAULT_SNAPSHOT_YEAR = 2025

  validates :amm_code,      presence: true
  validates :cmr_class,     inclusion: { in: CLASSES }
  validates :snapshot_year, presence: true
  validates :amm_code, uniqueness: { scope: :snapshot_year }

  scope :for_year, ->(year) { where(snapshot_year: year) }
  scope :cmr1,     -> { where(cmr_class: 'CMR1') }
  scope :cmr2,     -> { where(cmr_class: 'CMR2') }
  scope :authorised, -> { where(status: 'AUTORISE') }

  def self.default_snapshot_year
    defined?(EkylibreHve::CMR_SNAPSHOT_YEAR) ? EkylibreHve::CMR_SNAPSHOT_YEAR : DEFAULT_SNAPSHOT_YEAR
  end

  # Look up a product by its AMM number for a given year (defaults to
  # the snapshot year of the plugin, or of the core).
  def self.classify(amm_code, year: default_snapshot_year)
    return nil if amm_code.blank?
    where(amm_code: amm_code.to_s.strip, snapshot_year: year).limit(1).pluck(:cmr_class).first
  end
end
