-- Tables of the shared `lexicon` schema the application reads (Lexicon
-- 6.0.2 layout). They are not part of db/structure.sql: the schema is built
-- by `rake lexicon:load` from the Lexicon packages, which adds from this file
-- the tables and columns the packages do not provide (remote datasets,
-- datasets reserved to members, renamed columns).
--
-- Update it when a model starts reading a new lexicon table or column.

SET statement_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SET check_function_bodies = false;
SET client_min_messages = warning;

--
-- Name: lexicon; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS lexicon;


--
-- Name: datasource_credits; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.datasource_credits (
    datasource character varying,
    name character varying,
    url character varying,
    provider character varying,
    licence character varying,
    licence_url character varying,
    updated_at timestamp with time zone
);


--
-- Name: intervention_model_items; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.intervention_model_items (
    reference_name character varying NOT NULL,
    procedure_item_reference character varying NOT NULL,
    article_reference character varying,
    indicator_name character varying,
    indicator_value numeric(19,4),
    indicator_unit character varying,
    intervention_model_id character varying
);


--
-- Name: intervention_models; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.intervention_models (
    reference_name character varying NOT NULL,
    name jsonb,
    category_name jsonb,
    number character varying,
    procedure_reference character varying NOT NULL,
    working_flow numeric(19,4),
    working_flow_unit character varying
);


--
-- Name: master_agricultural_pictures; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_agricultural_pictures (
    id integer NOT NULL,
    domain character varying NOT NULL,
    name character varying NOT NULL,
    extension character varying NOT NULL,
    picture bytea NOT NULL
);


--
-- Name: master_agricultural_pictures_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.master_agricultural_pictures_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: master_agricultural_pictures_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.master_agricultural_pictures_id_seq OWNED BY lexicon.master_agricultural_pictures.id;


--
-- Name: master_budgets; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_budgets (
    activity_family character varying NOT NULL,
    budget_category character varying NOT NULL,
    variant character varying NOT NULL,
    mode character varying,
    proportionnal_key character varying,
    repetition integer NOT NULL,
    frequency character varying NOT NULL,
    start_month integer NOT NULL,
    quantity numeric(8,2) NOT NULL,
    unit_pretax_amount numeric(8,2) NOT NULL,
    tax_rate numeric(8,2) NOT NULL,
    unit character varying NOT NULL,
    direction character varying NOT NULL
);


--
-- Name: master_chart_of_accounts; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_chart_of_accounts (
    id integer NOT NULL,
    reference_name character varying,
    previous_reference_name character varying,
    fr_pcga character varying,
    fr_pcg82 character varying,
    name jsonb
);


--
-- Name: master_crop_production_cap_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_crop_production_cap_codes (
    cap_code character varying NOT NULL,
    cap_label character varying NOT NULL,
    production character varying NOT NULL,
    cap_precision character varying,
    cap_category character varying,
    is_seed boolean,
    year integer NOT NULL
);


--
-- Name: master_crop_production_cap_sna_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_crop_production_cap_sna_codes (
    reference_name character varying NOT NULL,
    nature character varying NOT NULL,
    parent character varying,
    translation_id character varying NOT NULL
);


--
-- Name: master_crop_production_tfi_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_crop_production_tfi_codes (
    tfi_code character varying NOT NULL,
    tfi_label character varying NOT NULL,
    production character varying,
    tfi_crop_group character varying,
    campaign integer NOT NULL
);


--
-- Name: master_dimensions; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_dimensions (
    reference_name character varying NOT NULL,
    symbol character varying NOT NULL,
    translation_id character varying NOT NULL
);


--
-- Name: master_doer_contracts; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_doer_contracts (
    reference_name character varying NOT NULL,
    worker_variant character varying NOT NULL,
    salaried boolean,
    contract_end character varying,
    legal_monthly_working_time numeric(8,2) NOT NULL,
    legal_monthly_offline_time numeric(8,2) NOT NULL,
    min_raw_wage_per_hour numeric(8,2) NOT NULL,
    salary_charges_ratio numeric(8,2) NOT NULL,
    farm_charges_ratio numeric(8,2) NOT NULL,
    translation_id character varying NOT NULL
);


--
-- Name: master_legal_positions; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_legal_positions (
    code character varying NOT NULL,
    name jsonb,
    nature character varying NOT NULL,
    country character varying NOT NULL,
    insee_code character varying NOT NULL,
    fiscal_positions text[]
);


--
-- Name: master_packagings; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_packagings (
    reference_name character varying NOT NULL,
    capacity numeric(25,10) NOT NULL,
    capacity_unit character varying NOT NULL,
    translation_id character varying NOT NULL
);


--
-- Name: master_phenological_stages; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_phenological_stages (
    id character varying NOT NULL,
    bbch_code character varying NOT NULL,
    variety character varying NOT NULL,
    biaggiolini character varying,
    eichhorn_lorenz character varying,
    chasselas_date character varying,
    label jsonb,
    description jsonb
);


--
-- Name: master_phytosanitary_prices; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_phytosanitary_prices (
    id character varying NOT NULL,
    reference_name character varying NOT NULL,
    reference_article_name integer NOT NULL,
    unit_pretax_amount numeric(19,4) NOT NULL,
    currency character varying NOT NULL,
    reference_packaging_name character varying NOT NULL,
    started_on date NOT NULL,
    usage character varying NOT NULL
);


--
-- Name: master_prices; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_prices (
    id character varying NOT NULL,
    reference_name character varying NOT NULL,
    reference_article_name character varying NOT NULL,
    unit_pretax_amount numeric(19,4) NOT NULL,
    currency character varying NOT NULL,
    reference_packaging_name character varying NOT NULL,
    started_on date NOT NULL,
    variant_id character varying,
    packaging_id character varying,
    usage character varying NOT NULL,
    main_indicator character varying,
    main_indicator_unit character varying,
    main_indicator_minimal_value numeric(19,4),
    main_indicator_maximal_value numeric(19,4),
    working_flow_value numeric(19,4),
    working_flow_unit character varying,
    threshold_min_value numeric(19,4),
    threshold_max_value numeric(19,4)
);


--
-- Name: master_production_documentations; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_production_documentations (
    production_reference_name character varying NOT NULL,
    source character varying NOT NULL,
    url character varying NOT NULL
);


--
-- Name: master_production_prices; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_production_prices (
    department_zone character varying NOT NULL,
    started_on date NOT NULL,
    nature character varying,
    price_duration interval NOT NULL,
    specie character varying NOT NULL,
    waiting_price numeric(8,2) NOT NULL,
    final_price numeric(8,2) NOT NULL,
    currency character varying NOT NULL,
    price_unit character varying NOT NULL,
    product_output_specie character varying NOT NULL,
    production_reference_name character varying,
    campaign integer,
    organic boolean,
    label character varying
);


--
-- Name: master_production_start_states; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_production_start_states (
    production character varying NOT NULL,
    year integer NOT NULL,
    key character varying NOT NULL
);


--
-- Name: master_production_yields; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_production_yields (
    department_zone character varying NOT NULL,
    specie character varying NOT NULL,
    production character varying NOT NULL,
    yield_value numeric(8,2) NOT NULL,
    yield_unit character varying NOT NULL,
    campaign integer NOT NULL
);


--
-- Name: master_productions; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_productions (
    reference_name character varying NOT NULL,
    activity_family character varying NOT NULL,
    specie character varying,
    usage character varying,
    started_on date NOT NULL,
    stopped_on date NOT NULL,
    agroedi_crop_code character varying,
    season character varying,
    life_duration interval,
    idea_botanic_family character varying,
    idea_specie_family character varying,
    idea_output_family character varying,
    color character varying,
    translation_id character varying NOT NULL
);


--
-- Name: master_taxonomy; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_taxonomy (
    reference_name character varying NOT NULL,
    parent character varying,
    taxonomic_rank character varying,
    translation_id character varying NOT NULL
);


--
-- Name: master_translations; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_translations (
    id character varying NOT NULL,
    fra character varying NOT NULL,
    eng character varying NOT NULL
);


--
-- Name: master_units; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_units (
    reference_name character varying NOT NULL,
    dimension character varying NOT NULL,
    symbol character varying NOT NULL,
    a numeric(25,10),
    d numeric(25,10),
    b numeric(25,10),
    translation_id character varying NOT NULL
);


--
-- Name: master_user_roles; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_user_roles (
    reference_name character varying NOT NULL,
    accesses text[],
    translation_id character varying NOT NULL
);


--
-- Name: master_variant_categories; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_variant_categories (
    reference_name character varying NOT NULL,
    family character varying NOT NULL,
    fixed_asset_account character varying,
    fixed_asset_allocation_account character varying,
    fixed_asset_expenses_account character varying,
    depreciation_percentage numeric(5,2),
    purchase_account character varying,
    sale_account character varying,
    stock_account character varying,
    stock_movement_account character varying,
    default_vat_rate numeric(5,2),
    payment_frequency_value integer,
    payment_frequency_unit character varying,
    pictogram character varying,
    translation_id character varying NOT NULL
);


--
-- Name: master_variant_natures; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_variant_natures (
    reference_name character varying NOT NULL,
    family character varying NOT NULL,
    population_counting character varying NOT NULL,
    frozen_indicators text[],
    variable_indicators text[],
    abilities text[],
    variety character varying NOT NULL,
    derivative_of character varying,
    pictogram character varying,
    translation_id character varying NOT NULL
);


--
-- Name: master_variants; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.master_variants (
    reference_name character varying NOT NULL,
    family character varying NOT NULL,
    category character varying NOT NULL,
    nature character varying NOT NULL,
    sub_family character varying,
    default_unit character varying NOT NULL,
    target_specie character varying,
    specie character varying,
    indicators jsonb,
    pictogram character varying,
    name_tags text[],
    translation_id character varying NOT NULL
);


--
-- Name: registered_administrative_areas; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_administrative_areas (
    kind character varying NOT NULL,
    code character varying NOT NULL,
    name character varying NOT NULL,
    parent_code character varying,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326),
    CONSTRAINT registered_administrative_areas_kind_chk CHECK (((kind)::text = ANY ((ARRAY['region'::character varying, 'department'::character varying])::text[])))
);


--
-- Name: registered_agricultural_naf_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_agricultural_naf_codes (
    code character varying NOT NULL,
    label jsonb NOT NULL
);


--
-- Name: registered_agricultural_naf_otex_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_agricultural_naf_otex_codes (
    id integer NOT NULL,
    otex_code character varying NOT NULL,
    naf_code character varying NOT NULL
);


--
-- Name: registered_agricultural_naf_otex_codes_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_agricultural_naf_otex_codes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_agricultural_naf_otex_codes_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_agricultural_naf_otex_codes_id_seq OWNED BY lexicon.registered_agricultural_naf_otex_codes.id;


--
-- Name: registered_agricultural_otex_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_agricultural_otex_codes (
    code character varying NOT NULL,
    label jsonb NOT NULL,
    parent_code character varying NOT NULL,
    parent_label jsonb NOT NULL
);


--
-- Name: registered_agroedi_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_agroedi_codes (
    repository_id integer NOT NULL,
    reference_id integer NOT NULL,
    reference_code character varying,
    reference_label character varying,
    ekylibre_scope character varying,
    ekylibre_value character varying
);


--
-- Name: registered_agroedi_crops; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_agroedi_crops (
    agroedi_code character varying NOT NULL,
    agroedi_name character varying NOT NULL,
    production character varying
);


--
-- Name: registered_area_items; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_area_items (
    id character varying NOT NULL,
    name jsonb,
    nature character varying,
    point postgis.geometry(Point,4326),
    shape postgis.geometry(MultiPolygon,4326),
    lines postgis.geometry(MultiLineString,4326),
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_cadastral_buildings; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cadastral_buildings (
    id integer NOT NULL,
    reference_name character varying,
    nature character varying,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_cadastral_buildings_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_cadastral_buildings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_cadastral_buildings_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_cadastral_buildings_id_seq OWNED BY lexicon.registered_cadastral_buildings.id;


--
-- Name: registered_cadastral_owners; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cadastral_owners (
    majic_number character varying NOT NULL,
    department_code character varying NOT NULL,
    siren character varying,
    denomination character varying,
    legal_form_code character varying,
    legal_form_short character varying,
    person_group_code character varying,
    person_group_label character varying
);


--
-- Name: registered_cadastral_parcel_owners; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cadastral_parcel_owners (
    id integer NOT NULL,
    cadastral_parcel_id character varying NOT NULL,
    town_insee_code character varying NOT NULL,
    department_code character varying NOT NULL,
    section_prefix character varying,
    section character varying,
    work_number character varying,
    parcel_surface_area integer,
    suf character varying,
    culture_nature_code character varying,
    suf_surface_area integer,
    address character varying,
    street_rivoli_code character varying,
    droit_code character varying,
    majic_number character varying NOT NULL,
    siren character varying
);


--
-- Name: registered_cadastral_parcel_owners_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_cadastral_parcel_owners_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_cadastral_parcel_owners_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_cadastral_parcel_owners_id_seq OWNED BY lexicon.registered_cadastral_parcel_owners.id;


--
-- Name: registered_cadastral_parcels; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cadastral_parcels (
    id character varying NOT NULL,
    town_insee_code character varying,
    section_prefix character varying,
    section character varying,
    work_number character varying,
    net_surface_area integer,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326),
    pm_owners_count integer DEFAULT 0,
    has_agricultural_pm_owner boolean DEFAULT false
);


--
-- Name: registered_cadastral_premises; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cadastral_premises (
    id integer NOT NULL,
    cadastral_parcel_id character varying NOT NULL,
    town_insee_code character varying NOT NULL,
    department_code character varying NOT NULL,
    section_prefix character varying,
    section character varying,
    work_number character varying,
    building character varying,
    entrance character varying,
    level character varying,
    door character varying,
    address character varying,
    street_rivoli_code character varying,
    droit_code character varying,
    majic_number character varying NOT NULL,
    siren character varying
);


--
-- Name: registered_cadastral_premises_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_cadastral_premises_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_cadastral_premises_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_cadastral_premises_id_seq OWNED BY lexicon.registered_cadastral_premises.id;


--
-- Name: registered_cadastral_prices; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cadastral_prices (
    id integer NOT NULL,
    mutation_id character varying,
    mutation_date date,
    mutation_reference character varying,
    mutation_nature character varying,
    cadastral_price numeric(14,2),
    cadastral_parcel_id character varying,
    building_nature character varying,
    building_area integer,
    cadastral_parcel_area integer,
    address character varying,
    postal_code character varying,
    city character varying,
    department character varying,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_cadastral_prices_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_cadastral_prices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_cadastral_prices_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_cadastral_prices_id_seq OWNED BY lexicon.registered_cadastral_prices.id;


--
-- Name: registered_cap_beneficiaries; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cap_beneficiaries (
    id integer NOT NULL,
    siren character varying NOT NULL,
    year integer NOT NULL,
    beneficiary_name character varying,
    beneficiary_firstname character varying,
    company_name character varying,
    commune character varying,
    feaga_total numeric(14,2),
    feader_total numeric(14,2),
    cofinanced_total numeric(14,2),
    total_feader_cofinanced numeric(14,2),
    total_eu_cofinanced numeric(14,2)
);


--
-- Name: registered_cap_beneficiaries_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_cap_beneficiaries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_cap_beneficiaries_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_cap_beneficiaries_id_seq OWNED BY lexicon.registered_cap_beneficiaries.id;


--
-- Name: registered_cap_subsidies; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_cap_subsidies (
    id integer NOT NULL,
    siren character varying NOT NULL,
    year integer NOT NULL,
    intervention_code character varying NOT NULL,
    intervention_label character varying,
    intervention_objective text,
    intervention_start_date date,
    intervention_end_date date,
    feaga_amount numeric(14,2),
    feader_amount numeric(14,2),
    cofinanced_amount numeric(14,2)
);


--
-- Name: registered_cap_subsidies_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_cap_subsidies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_cap_subsidies_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_cap_subsidies_id_seq OWNED BY lexicon.registered_cap_subsidies.id;


--
-- Name: registered_enterprises; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_enterprises (
    establishment_number character varying NOT NULL,
    french_main_activity_code character varying NOT NULL,
    name character varying,
    address character varying,
    postal_code character varying,
    city character varying,
    insee_code character varying,
    country character varying,
    centroid postgis.geometry(Point,4326),
    siren character varying
);


--
-- Name: registered_eu_market_prices; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_eu_market_prices (
    id character varying NOT NULL,
    nature character varying,
    category character varying,
    specie character varying,
    production_reference_name character varying,
    sector_code character varying,
    product_code character varying,
    product_label character varying,
    product_description character varying,
    unit_value integer,
    unit_name character varying,
    country character varying,
    price numeric(8,2),
    start_date date,
    end_date date
);


--
-- Name: registered_graphic_parcels; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_graphic_parcels (
    id character varying NOT NULL,
    cap_crop_code character varying,
    city_name character varying,
    shape postgis.geometry(Polygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_hourly_weathers; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_hourly_weathers (
    station_id character varying,
    started_at timestamp without time zone,
    mesured_delay interval,
    average_temp numeric(19,4),
    min_temp numeric(19,4),
    max_temp numeric(19,4),
    rain numeric(19,4),
    max_wind_speed numeric(19,4),
    wind_direction numeric(19,4),
    frozen_duration numeric(19,4),
    humidity numeric(19,4),
    soil_state character varying,
    pressure numeric(19,4),
    weather_description character varying
);


--
-- Name: registered_hydrographic_items; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_hydrographic_items (
    id character varying NOT NULL,
    name jsonb,
    nature character varying,
    point postgis.geometry(Point,4326),
    shape postgis.geometry(MultiPolygon,4326),
    lines postgis.geometry(MultiLineString,4326),
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_msa_populations; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_msa_populations (
    id integer NOT NULL,
    insee_code character varying NOT NULL,
    city_name character varying,
    year integer NOT NULL,
    new_contracts integer,
    farm_chiefs integer,
    retired_non_salaried integer,
    retired_salaried integer
);


--
-- Name: registered_msa_populations_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_msa_populations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_msa_populations_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_msa_populations_id_seq OWNED BY lexicon.registered_msa_populations.id;


--
-- Name: registered_natural_zones; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_natural_zones (
    id character varying NOT NULL,
    name character varying,
    nature character varying NOT NULL,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_phytosanitary_cropsets; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_phytosanitary_cropsets (
    id character varying NOT NULL,
    name character varying NOT NULL,
    label jsonb,
    crop_names text[],
    crop_labels jsonb,
    record_checksum integer
);


--
-- Name: registered_phytosanitary_products; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_phytosanitary_products (
    id integer NOT NULL,
    reference_name character varying NOT NULL,
    name character varying NOT NULL,
    other_names text[],
    natures text[],
    active_compounds text[],
    france_maaid character varying NOT NULL,
    mix_category_codes integer[],
    in_field_reentry_delay interval,
    state character varying NOT NULL,
    started_on date,
    stopped_on date,
    allowed_mentions jsonb,
    restricted_mentions character varying,
    operator_protection_mentions text,
    firm_name character varying,
    product_type character varying,
    record_checksum integer
);


--
-- Name: registered_phytosanitary_risks; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_phytosanitary_risks (
    product_id integer NOT NULL,
    risk_code character varying NOT NULL,
    risk_phrase character varying NOT NULL,
    record_checksum integer
);


--
-- Name: registered_phytosanitary_symbols; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_phytosanitary_symbols (
    id character varying NOT NULL,
    symbol_name character varying
);


--
-- Name: registered_phytosanitary_target_name_to_pfi_targets; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_phytosanitary_target_name_to_pfi_targets (
    ephy_name character varying NOT NULL,
    pfi_id integer,
    pfi_name character varying,
    default_pfi_treatment_type_id character varying
);


--
-- Name: registered_phytosanitary_usages; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_phytosanitary_usages (
    id character varying NOT NULL,
    lib_court integer,
    product_id integer NOT NULL,
    ephy_usage_phrase character varying NOT NULL,
    crop jsonb,
    crop_label_fra character varying,
    species text[],
    target_name jsonb,
    target_name_label_fra character varying,
    description jsonb,
    treatment jsonb,
    dose_quantity numeric(19,4),
    dose_unit character varying,
    dose_unit_name character varying,
    dose_unit_factor real,
    pre_harvest_delay interval,
    pre_harvest_delay_bbch integer,
    applications_count integer,
    applications_frequency interval,
    development_stage_min integer,
    development_stage_max integer,
    usage_conditions character varying,
    untreated_buffer_aquatic integer,
    untreated_buffer_arthropod integer,
    untreated_buffer_plants integer,
    decision_date date,
    state character varying NOT NULL,
    extract_spray_volume_max_quantity character varying,
    extract_spray_volume_max_unit character varying,
    spray_volume_max_quantity numeric(19,4),
    spray_volume_max_unit character varying,
    spray_volume_max_unit_name character varying,
    spray_volume_max_dose_quantity numeric(19,4),
    spray_volume_max_dose_unit character varying,
    spray_volume_max_dose_unit_name character varying,
    record_checksum integer
);


--
-- Name: registered_postal_codes; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_postal_codes (
    id character varying NOT NULL,
    country character varying NOT NULL,
    code character varying NOT NULL,
    city_name character varying NOT NULL,
    postal_code character varying NOT NULL,
    city_delivery_name character varying,
    city_delivery_detail character varying,
    city_centroid postgis.geometry(Point,4326),
    city_shape postgis.geometry(MultiPolygon,4326)
);


--
-- Name: registered_protected_water_zones; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_protected_water_zones (
    id character varying NOT NULL,
    administrative_zone character varying,
    creator_name character varying,
    name character varying,
    updated_on date,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_quality_and_origin_signs; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_quality_and_origin_signs (
    id integer NOT NULL,
    ida integer NOT NULL,
    geographic_area character varying,
    fr_sign character varying,
    eu_sign character varying,
    product_human_name jsonb,
    product_human_name_fra character varying,
    reference_number character varying
);


--
-- Name: registered_rica_holdings; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_rica_holdings (
    id integer NOT NULL,
    idnum integer NOT NULL,
    year integer NOT NULL,
    region_code character varying,
    new_region_code character varying,
    ote_17 character varying,
    ote_64 character varying,
    economic_dimension_class character varying,
    legal_form character varying,
    altitude_zone character varying,
    less_favoured_zone character varying,
    environmental_zone character varying,
    closing_date date,
    sau_ha numeric(14,2),
    total_area_ha numeric(14,2),
    gross_product numeric(14,2),
    gross_operating_surplus numeric(14,2),
    operating_result numeric(14,2),
    extrapolation_coefficient numeric(14,4),
    data jsonb
);


--
-- Name: registered_rica_holdings_id_seq; Type: SEQUENCE; Schema: lexicon; Owner: -
--

CREATE SEQUENCE lexicon.registered_rica_holdings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registered_rica_holdings_id_seq; Type: SEQUENCE OWNED BY; Schema: lexicon; Owner: -
--

ALTER SEQUENCE lexicon.registered_rica_holdings_id_seq OWNED BY lexicon.registered_rica_holdings.id;


--
-- Name: registered_rica_modalities; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_rica_modalities (
    year integer NOT NULL,
    variable_code character varying NOT NULL,
    modality_code character varying NOT NULL,
    label character varying
);


--
-- Name: registered_rica_variables; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_rica_variables (
    year integer NOT NULL,
    code character varying NOT NULL,
    label character varying,
    data_type character varying,
    length integer
);


--
-- Name: registered_seed_varieties; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_seed_varieties (
    id character varying NOT NULL,
    id_specie character varying NOT NULL,
    specie_name jsonb,
    specie_name_fra character varying,
    variety_name character varying,
    registration_date date
);


--
-- Name: registered_soil_available_water_capacities; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_soil_available_water_capacities (
    id character varying NOT NULL,
    available_water_reference_value integer,
    available_water_min_value numeric(19,4),
    available_water_max_value numeric(19,4),
    available_water_unit character varying,
    available_water_label character varying,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_soil_depths; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_soil_depths (
    id character varying NOT NULL,
    soil_depth_value numeric(19,4),
    soil_depth_unit character varying,
    shape postgis.geometry(MultiPolygon,4326) NOT NULL,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: registered_vine_varieties; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_vine_varieties (
    id character varying NOT NULL,
    short_name character varying NOT NULL,
    long_name character varying,
    category character varying NOT NULL,
    fr_validated boolean,
    utilities text[],
    color character varying,
    custom_code character varying
);


--
-- Name: registered_weather_stations; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.registered_weather_stations (
    reference_name character varying NOT NULL,
    country character varying NOT NULL,
    country_zone character varying NOT NULL,
    station_code character varying NOT NULL,
    station_name character varying NOT NULL,
    elevation integer,
    centroid postgis.geometry(Point,4326)
);


--
-- Name: technical_sequences; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.technical_sequences (
    reference_name character varying NOT NULL,
    family character varying,
    production_reference_name character varying NOT NULL,
    production_system character varying,
    translation_id character varying NOT NULL
);


--
-- Name: technical_workflow_procedure_items; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.technical_workflow_procedure_items (
    reference_name character varying NOT NULL,
    actor_reference character varying,
    procedure_item_reference character varying,
    article_reference character varying,
    quantity numeric(19,4),
    unit character varying,
    procedure_reference character varying NOT NULL,
    technical_workflow_procedure_id character varying NOT NULL
);


--
-- Name: technical_workflow_procedures; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.technical_workflow_procedures (
    reference_name character varying NOT NULL,
    "position" integer NOT NULL,
    name jsonb NOT NULL,
    repetition integer,
    frequency character varying,
    period character varying,
    bbch_stage character varying,
    procedure_reference character varying NOT NULL,
    technical_workflow_id character varying NOT NULL
);


--
-- Name: technical_workflow_sequences; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.technical_workflow_sequences (
    technical_sequence_id character varying NOT NULL,
    year_start integer,
    year_stop integer,
    technical_workflow_id character varying NOT NULL
);


--
-- Name: technical_workflows; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.technical_workflows (
    reference_name character varying NOT NULL,
    family character varying,
    production_reference_name character varying,
    production_system character varying,
    start_day integer,
    start_month integer,
    unit character varying,
    life_state character varying,
    life_cycle character varying,
    plant_density integer,
    translation_id character varying NOT NULL
);


--
-- Name: version; Type: TABLE; Schema: lexicon; Owner: -
--

CREATE TABLE lexicon.version (
    version character varying
);


--
-- Name: master_agricultural_pictures id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_agricultural_pictures ALTER COLUMN id SET DEFAULT nextval('lexicon.master_agricultural_pictures_id_seq'::regclass);


--
-- Name: registered_agricultural_naf_otex_codes id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_agricultural_naf_otex_codes ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_agricultural_naf_otex_codes_id_seq'::regclass);


--
-- Name: registered_cadastral_buildings id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_buildings ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_cadastral_buildings_id_seq'::regclass);


--
-- Name: registered_cadastral_parcel_owners id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_parcel_owners ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_cadastral_parcel_owners_id_seq'::regclass);


--
-- Name: registered_cadastral_premises id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_premises ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_cadastral_premises_id_seq'::regclass);


--
-- Name: registered_cadastral_prices id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_prices ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_cadastral_prices_id_seq'::regclass);


--
-- Name: registered_cap_beneficiaries id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cap_beneficiaries ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_cap_beneficiaries_id_seq'::regclass);


--
-- Name: registered_cap_subsidies id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cap_subsidies ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_cap_subsidies_id_seq'::regclass);


--
-- Name: registered_msa_populations id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_msa_populations ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_msa_populations_id_seq'::regclass);


--
-- Name: registered_rica_holdings id; Type: DEFAULT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_rica_holdings ALTER COLUMN id SET DEFAULT nextval('lexicon.registered_rica_holdings_id_seq'::regclass);


--
-- Name: intervention_model_items intervention_model_items_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.intervention_model_items
    ADD CONSTRAINT intervention_model_items_pkey PRIMARY KEY (reference_name);


--
-- Name: intervention_models intervention_models_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.intervention_models
    ADD CONSTRAINT intervention_models_pkey PRIMARY KEY (reference_name);


--
-- Name: master_agricultural_pictures master_agricultural_pictures_domain_name_extension_key; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_agricultural_pictures
    ADD CONSTRAINT master_agricultural_pictures_domain_name_extension_key UNIQUE (domain, name, extension);


--
-- Name: master_agricultural_pictures master_agricultural_pictures_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_agricultural_pictures
    ADD CONSTRAINT master_agricultural_pictures_pkey PRIMARY KEY (id);


--
-- Name: master_chart_of_accounts master_chart_of_accounts_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_chart_of_accounts
    ADD CONSTRAINT master_chart_of_accounts_pkey PRIMARY KEY (id);


--
-- Name: master_crop_production_cap_codes master_crop_production_cap_codes_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_crop_production_cap_codes
    ADD CONSTRAINT master_crop_production_cap_codes_pkey PRIMARY KEY (cap_code, production, year);


--
-- Name: master_crop_production_cap_sna_codes master_crop_production_cap_sna_codes_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_crop_production_cap_sna_codes
    ADD CONSTRAINT master_crop_production_cap_sna_codes_pkey PRIMARY KEY (reference_name);


--
-- Name: master_dimensions master_dimensions_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_dimensions
    ADD CONSTRAINT master_dimensions_pkey PRIMARY KEY (reference_name);


--
-- Name: master_doer_contracts master_doer_contracts_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_doer_contracts
    ADD CONSTRAINT master_doer_contracts_pkey PRIMARY KEY (reference_name);


--
-- Name: master_legal_positions master_legal_positions_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_legal_positions
    ADD CONSTRAINT master_legal_positions_pkey PRIMARY KEY (code);


--
-- Name: master_packagings master_packagings_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_packagings
    ADD CONSTRAINT master_packagings_pkey PRIMARY KEY (reference_name);


--
-- Name: master_phenological_stages master_phenological_stages_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_phenological_stages
    ADD CONSTRAINT master_phenological_stages_pkey PRIMARY KEY (id);


--
-- Name: master_phytosanitary_prices master_phytosanitary_prices_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_phytosanitary_prices
    ADD CONSTRAINT master_phytosanitary_prices_pkey PRIMARY KEY (id);


--
-- Name: master_prices master_prices_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_prices
    ADD CONSTRAINT master_prices_pkey PRIMARY KEY (id);


--
-- Name: master_production_documentations master_production_documentations_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_production_documentations
    ADD CONSTRAINT master_production_documentations_pkey PRIMARY KEY (production_reference_name, source);


--
-- Name: master_productions master_productions_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_productions
    ADD CONSTRAINT master_productions_pkey PRIMARY KEY (reference_name);


--
-- Name: master_taxonomy master_taxonomy_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_taxonomy
    ADD CONSTRAINT master_taxonomy_pkey PRIMARY KEY (reference_name);


--
-- Name: master_translations master_translations_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_translations
    ADD CONSTRAINT master_translations_pkey PRIMARY KEY (id);


--
-- Name: master_units master_units_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_units
    ADD CONSTRAINT master_units_pkey PRIMARY KEY (reference_name);


--
-- Name: master_user_roles master_user_roles_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_user_roles
    ADD CONSTRAINT master_user_roles_pkey PRIMARY KEY (reference_name);


--
-- Name: master_variant_categories master_variant_categories_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_variant_categories
    ADD CONSTRAINT master_variant_categories_pkey PRIMARY KEY (reference_name);


--
-- Name: master_variant_natures master_variant_natures_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_variant_natures
    ADD CONSTRAINT master_variant_natures_pkey PRIMARY KEY (reference_name);


--
-- Name: master_variants master_variants_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.master_variants
    ADD CONSTRAINT master_variants_pkey PRIMARY KEY (reference_name);


--
-- Name: registered_administrative_areas registered_administrative_areas_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_administrative_areas
    ADD CONSTRAINT registered_administrative_areas_pkey PRIMARY KEY (kind, code);


--
-- Name: registered_agricultural_naf_codes registered_agricultural_naf_codes_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_agricultural_naf_codes
    ADD CONSTRAINT registered_agricultural_naf_codes_pkey PRIMARY KEY (code);


--
-- Name: registered_agricultural_naf_otex_codes registered_agricultural_naf_otex_codes_otex_code_naf_code_key; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_agricultural_naf_otex_codes
    ADD CONSTRAINT registered_agricultural_naf_otex_codes_otex_code_naf_code_key UNIQUE (otex_code, naf_code);


--
-- Name: registered_agricultural_naf_otex_codes registered_agricultural_naf_otex_codes_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_agricultural_naf_otex_codes
    ADD CONSTRAINT registered_agricultural_naf_otex_codes_pkey PRIMARY KEY (id);


--
-- Name: registered_agricultural_otex_codes registered_agricultural_otex_codes_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_agricultural_otex_codes
    ADD CONSTRAINT registered_agricultural_otex_codes_pkey PRIMARY KEY (code);


--
-- Name: registered_area_items registered_area_items_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_area_items
    ADD CONSTRAINT registered_area_items_pkey PRIMARY KEY (id);


--
-- Name: registered_cadastral_buildings registered_cadastral_buildings_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_buildings
    ADD CONSTRAINT registered_cadastral_buildings_pkey PRIMARY KEY (id);


--
-- Name: registered_cadastral_owners registered_cadastral_owners_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_owners
    ADD CONSTRAINT registered_cadastral_owners_pkey PRIMARY KEY (majic_number, department_code);


--
-- Name: registered_cadastral_parcel_owners registered_cadastral_parcel_owners_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_parcel_owners
    ADD CONSTRAINT registered_cadastral_parcel_owners_pkey PRIMARY KEY (id);


--
-- Name: registered_cadastral_parcels registered_cadastral_parcels_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_parcels
    ADD CONSTRAINT registered_cadastral_parcels_pkey PRIMARY KEY (id);


--
-- Name: registered_cadastral_premises registered_cadastral_premises_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_premises
    ADD CONSTRAINT registered_cadastral_premises_pkey PRIMARY KEY (id);


--
-- Name: registered_cadastral_prices registered_cadastral_prices_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cadastral_prices
    ADD CONSTRAINT registered_cadastral_prices_pkey PRIMARY KEY (id);


--
-- Name: registered_cap_beneficiaries registered_cap_beneficiaries_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cap_beneficiaries
    ADD CONSTRAINT registered_cap_beneficiaries_pkey PRIMARY KEY (id);


--
-- Name: registered_cap_beneficiaries registered_cap_beneficiaries_siren_year_key; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cap_beneficiaries
    ADD CONSTRAINT registered_cap_beneficiaries_siren_year_key UNIQUE (siren, year);


--
-- Name: registered_cap_subsidies registered_cap_subsidies_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_cap_subsidies
    ADD CONSTRAINT registered_cap_subsidies_pkey PRIMARY KEY (id);


--
-- Name: registered_enterprises registered_enterprises_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_enterprises
    ADD CONSTRAINT registered_enterprises_pkey PRIMARY KEY (establishment_number);


--
-- Name: registered_eu_market_prices registered_eu_market_prices_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_eu_market_prices
    ADD CONSTRAINT registered_eu_market_prices_pkey PRIMARY KEY (id);


--
-- Name: registered_hydrographic_items registered_hydrographic_items_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_hydrographic_items
    ADD CONSTRAINT registered_hydrographic_items_pkey PRIMARY KEY (id);


--
-- Name: registered_msa_populations registered_msa_populations_insee_code_year_key; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_msa_populations
    ADD CONSTRAINT registered_msa_populations_insee_code_year_key UNIQUE (insee_code, year);


--
-- Name: registered_msa_populations registered_msa_populations_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_msa_populations
    ADD CONSTRAINT registered_msa_populations_pkey PRIMARY KEY (id);


--
-- Name: registered_phytosanitary_cropsets registered_phytosanitary_cropsets_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_phytosanitary_cropsets
    ADD CONSTRAINT registered_phytosanitary_cropsets_pkey PRIMARY KEY (id);


--
-- Name: registered_phytosanitary_products registered_phytosanitary_products_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_phytosanitary_products
    ADD CONSTRAINT registered_phytosanitary_products_pkey PRIMARY KEY (id);


--
-- Name: registered_phytosanitary_risks registered_phytosanitary_risks_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_phytosanitary_risks
    ADD CONSTRAINT registered_phytosanitary_risks_pkey PRIMARY KEY (product_id, risk_code);


--
-- Name: registered_phytosanitary_symbols registered_phytosanitary_symbols_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_phytosanitary_symbols
    ADD CONSTRAINT registered_phytosanitary_symbols_pkey PRIMARY KEY (id);


--
-- Name: registered_phytosanitary_target_name_to_pfi_targets registered_phytosanitary_target_name_to_pfi_targets_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_phytosanitary_target_name_to_pfi_targets
    ADD CONSTRAINT registered_phytosanitary_target_name_to_pfi_targets_pkey PRIMARY KEY (ephy_name);


--
-- Name: registered_phytosanitary_usages registered_phytosanitary_usages_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_phytosanitary_usages
    ADD CONSTRAINT registered_phytosanitary_usages_pkey PRIMARY KEY (id);


--
-- Name: registered_postal_codes registered_postal_codes_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_postal_codes
    ADD CONSTRAINT registered_postal_codes_pkey PRIMARY KEY (id);


--
-- Name: registered_quality_and_origin_signs registered_quality_and_origin_signs_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_quality_and_origin_signs
    ADD CONSTRAINT registered_quality_and_origin_signs_pkey PRIMARY KEY (id);


--
-- Name: registered_rica_holdings registered_rica_holdings_idnum_year_key; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_rica_holdings
    ADD CONSTRAINT registered_rica_holdings_idnum_year_key UNIQUE (idnum, year);


--
-- Name: registered_rica_holdings registered_rica_holdings_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_rica_holdings
    ADD CONSTRAINT registered_rica_holdings_pkey PRIMARY KEY (id);


--
-- Name: registered_rica_modalities registered_rica_modalities_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_rica_modalities
    ADD CONSTRAINT registered_rica_modalities_pkey PRIMARY KEY (year, variable_code, modality_code);


--
-- Name: registered_rica_variables registered_rica_variables_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_rica_variables
    ADD CONSTRAINT registered_rica_variables_pkey PRIMARY KEY (year, code);


--
-- Name: registered_seed_varieties registered_seed_varieties_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_seed_varieties
    ADD CONSTRAINT registered_seed_varieties_pkey PRIMARY KEY (id);


--
-- Name: registered_soil_available_water_capacities registered_soil_available_water_capacities_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_soil_available_water_capacities
    ADD CONSTRAINT registered_soil_available_water_capacities_pkey PRIMARY KEY (id);


--
-- Name: registered_soil_depths registered_soil_depths_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_soil_depths
    ADD CONSTRAINT registered_soil_depths_pkey PRIMARY KEY (id);


--
-- Name: registered_vine_varieties registered_vine_varieties_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_vine_varieties
    ADD CONSTRAINT registered_vine_varieties_pkey PRIMARY KEY (id);


--
-- Name: registered_weather_stations registered_weather_stations_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.registered_weather_stations
    ADD CONSTRAINT registered_weather_stations_pkey PRIMARY KEY (reference_name);


--
-- Name: technical_sequences technical_sequences_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.technical_sequences
    ADD CONSTRAINT technical_sequences_pkey PRIMARY KEY (reference_name);


--
-- Name: technical_workflow_procedure_items technical_workflow_procedure_items_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.technical_workflow_procedure_items
    ADD CONSTRAINT technical_workflow_procedure_items_pkey PRIMARY KEY (reference_name);


--
-- Name: technical_workflow_procedures technical_workflow_procedures_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.technical_workflow_procedures
    ADD CONSTRAINT technical_workflow_procedures_pkey PRIMARY KEY (reference_name);


--
-- Name: technical_workflows technical_workflows_pkey; Type: CONSTRAINT; Schema: lexicon; Owner: -
--

ALTER TABLE ONLY lexicon.technical_workflows
    ADD CONSTRAINT technical_workflows_pkey PRIMARY KEY (reference_name);


--
-- Name: intervention_model_items_article_reference; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_model_items_article_reference ON lexicon.intervention_model_items USING btree (article_reference);


--
-- Name: intervention_model_items_intervention_model_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_model_items_intervention_model_id ON lexicon.intervention_model_items USING btree (intervention_model_id);


--
-- Name: intervention_model_items_procedure_item_reference; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_model_items_procedure_item_reference ON lexicon.intervention_model_items USING btree (procedure_item_reference);


--
-- Name: intervention_model_items_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_model_items_reference_name ON lexicon.intervention_model_items USING btree (reference_name);


--
-- Name: intervention_models_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_models_name ON lexicon.intervention_models USING btree (name);


--
-- Name: intervention_models_procedure_reference; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_models_procedure_reference ON lexicon.intervention_models USING btree (procedure_reference);


--
-- Name: intervention_models_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX intervention_models_reference_name ON lexicon.intervention_models USING btree (reference_name);


--
-- Name: master_agricultural_pictures_domain; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_agricultural_pictures_domain ON lexicon.master_agricultural_pictures USING btree (domain);


--
-- Name: master_agricultural_pictures_domain_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_agricultural_pictures_domain_name ON lexicon.master_agricultural_pictures USING btree (domain, name);


--
-- Name: master_agricultural_pictures_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_agricultural_pictures_id ON lexicon.master_agricultural_pictures USING btree (id);


--
-- Name: master_budgets_variant; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_budgets_variant ON lexicon.master_budgets USING btree (variant);


--
-- Name: master_chart_of_accounts_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_chart_of_accounts_reference_name ON lexicon.master_chart_of_accounts USING btree (reference_name);


--
-- Name: master_dimensions_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_dimensions_reference_name ON lexicon.master_dimensions USING btree (reference_name);


--
-- Name: master_packagings_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_packagings_reference_name ON lexicon.master_packagings USING btree (reference_name);


--
-- Name: master_prices_reference_article_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_prices_reference_article_name ON lexicon.master_prices USING btree (reference_article_name);


--
-- Name: master_prices_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_prices_reference_name ON lexicon.master_prices USING btree (reference_name);


--
-- Name: master_prices_reference_packaging_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_prices_reference_packaging_name ON lexicon.master_prices USING btree (reference_packaging_name);


--
-- Name: master_production_documentations_source; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_documentations_source ON lexicon.master_production_documentations USING btree (source);


--
-- Name: master_production_prices_department_zone; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_prices_department_zone ON lexicon.master_production_prices USING btree (department_zone);


--
-- Name: master_production_prices_product_output_specie; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_prices_product_output_specie ON lexicon.master_production_prices USING btree (product_output_specie);


--
-- Name: master_production_prices_specie; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_prices_specie ON lexicon.master_production_prices USING btree (specie);


--
-- Name: master_production_prices_started_on; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_prices_started_on ON lexicon.master_production_prices USING btree (started_on);


--
-- Name: master_production_yields_campaign; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_yields_campaign ON lexicon.master_production_yields USING btree (campaign);


--
-- Name: master_production_yields_production; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_yields_production ON lexicon.master_production_yields USING btree (production);


--
-- Name: master_production_yields_specie; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_production_yields_specie ON lexicon.master_production_yields USING btree (specie);


--
-- Name: master_productions_activity_family; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_productions_activity_family ON lexicon.master_productions USING btree (activity_family);


--
-- Name: master_productions_agroedi_crop_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_productions_agroedi_crop_code ON lexicon.master_productions USING btree (agroedi_crop_code);


--
-- Name: master_productions_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_productions_reference_name ON lexicon.master_productions USING btree (reference_name);


--
-- Name: master_productions_specie; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_productions_specie ON lexicon.master_productions USING btree (specie);


--
-- Name: master_taxonomy_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_taxonomy_reference_name ON lexicon.master_taxonomy USING btree (reference_name);


--
-- Name: master_units_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_units_reference_name ON lexicon.master_units USING btree (reference_name);


--
-- Name: master_variant_categories_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_variant_categories_reference_name ON lexicon.master_variant_categories USING btree (reference_name);


--
-- Name: master_variant_natures_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_variant_natures_reference_name ON lexicon.master_variant_natures USING btree (reference_name);


--
-- Name: master_variants_category; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_variants_category ON lexicon.master_variants USING btree (category);


--
-- Name: master_variants_nature; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_variants_nature ON lexicon.master_variants USING btree (nature);


--
-- Name: master_variants_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX master_variants_reference_name ON lexicon.master_variants USING btree (reference_name);


--
-- Name: registered_administrative_areas_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_administrative_areas_centroid ON lexicon.registered_administrative_areas USING gist (centroid);


--
-- Name: registered_administrative_areas_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_administrative_areas_code ON lexicon.registered_administrative_areas USING btree (code);


--
-- Name: registered_administrative_areas_parent_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_administrative_areas_parent_code ON lexicon.registered_administrative_areas USING btree (parent_code);


--
-- Name: registered_administrative_areas_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_administrative_areas_shape ON lexicon.registered_administrative_areas USING gist (shape);


--
-- Name: registered_agricultural_naf_otex_codes_naf_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_agricultural_naf_otex_codes_naf_code ON lexicon.registered_agricultural_naf_otex_codes USING btree (naf_code);


--
-- Name: registered_agricultural_naf_otex_codes_otex_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_agricultural_naf_otex_codes_otex_code ON lexicon.registered_agricultural_naf_otex_codes USING btree (otex_code);


--
-- Name: registered_agricultural_otex_codes_parent_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_agricultural_otex_codes_parent_code ON lexicon.registered_agricultural_otex_codes USING btree (parent_code);


--
-- Name: registered_agroedi_codes_reference_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_agroedi_codes_reference_code ON lexicon.registered_agroedi_codes USING btree (reference_code);


--
-- Name: registered_area_items_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_area_items_centroid ON lexicon.registered_area_items USING gist (centroid);


--
-- Name: registered_area_items_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_area_items_id ON lexicon.registered_area_items USING btree (id);


--
-- Name: registered_area_items_lines; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_area_items_lines ON lexicon.registered_area_items USING gist (lines);


--
-- Name: registered_area_items_nature; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_area_items_nature ON lexicon.registered_area_items USING btree (nature);


--
-- Name: registered_area_items_point; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_area_items_point ON lexicon.registered_area_items USING gist (point);


--
-- Name: registered_area_items_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_area_items_shape ON lexicon.registered_area_items USING gist (shape);


--
-- Name: registered_cadastral_buildings_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_buildings_centroid ON lexicon.registered_cadastral_buildings USING gist (centroid);


--
-- Name: registered_cadastral_buildings_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_buildings_id ON lexicon.registered_cadastral_buildings USING btree (id);


--
-- Name: registered_cadastral_buildings_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_buildings_reference_name ON lexicon.registered_cadastral_buildings USING btree (reference_name);


--
-- Name: registered_cadastral_buildings_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_buildings_shape ON lexicon.registered_cadastral_buildings USING gist (shape);


--
-- Name: registered_cadastral_owners_denomination; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_owners_denomination ON lexicon.registered_cadastral_owners USING btree (denomination);


--
-- Name: registered_cadastral_owners_department; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_owners_department ON lexicon.registered_cadastral_owners USING btree (department_code);


--
-- Name: registered_cadastral_owners_majic; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_owners_majic ON lexicon.registered_cadastral_owners USING btree (majic_number);


--
-- Name: registered_cadastral_owners_person_group; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_owners_person_group ON lexicon.registered_cadastral_owners USING btree (person_group_code);


--
-- Name: registered_cadastral_owners_siren; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_owners_siren ON lexicon.registered_cadastral_owners USING btree (siren);


--
-- Name: registered_cadastral_parcel_owners_culture; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_culture ON lexicon.registered_cadastral_parcel_owners USING btree (culture_nature_code);


--
-- Name: registered_cadastral_parcel_owners_department; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_department ON lexicon.registered_cadastral_parcel_owners USING btree (department_code);


--
-- Name: registered_cadastral_parcel_owners_insee; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_insee ON lexicon.registered_cadastral_parcel_owners USING btree (town_insee_code);


--
-- Name: registered_cadastral_parcel_owners_majic; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_majic ON lexicon.registered_cadastral_parcel_owners USING btree (majic_number);


--
-- Name: registered_cadastral_parcel_owners_majic_dept; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_majic_dept ON lexicon.registered_cadastral_parcel_owners USING btree (majic_number, department_code);


--
-- Name: registered_cadastral_parcel_owners_parcel_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_parcel_id ON lexicon.registered_cadastral_parcel_owners USING btree (cadastral_parcel_id);


--
-- Name: registered_cadastral_parcel_owners_siren; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcel_owners_siren ON lexicon.registered_cadastral_parcel_owners USING btree (siren);


--
-- Name: registered_cadastral_parcels_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_centroid ON lexicon.registered_cadastral_parcels USING gist (centroid);


--
-- Name: registered_cadastral_parcels_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_id ON lexicon.registered_cadastral_parcels USING btree (id);


--
-- Name: registered_cadastral_parcels_pm_owners_count; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_pm_owners_count ON lexicon.registered_cadastral_parcels USING btree (pm_owners_count) WHERE (pm_owners_count > 0);


--
-- Name: registered_cadastral_parcels_section; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_section ON lexicon.registered_cadastral_parcels USING btree (section);


--
-- Name: registered_cadastral_parcels_section_prefix; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_section_prefix ON lexicon.registered_cadastral_parcels USING btree (section_prefix);


--
-- Name: registered_cadastral_parcels_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_shape ON lexicon.registered_cadastral_parcels USING gist (shape);


--
-- Name: registered_cadastral_parcels_town_insee_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_town_insee_code ON lexicon.registered_cadastral_parcels USING btree (town_insee_code);


--
-- Name: registered_cadastral_parcels_work_number; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_parcels_work_number ON lexicon.registered_cadastral_parcels USING btree (work_number);


--
-- Name: registered_cadastral_premises_department; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_premises_department ON lexicon.registered_cadastral_premises USING btree (department_code);


--
-- Name: registered_cadastral_premises_insee; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_premises_insee ON lexicon.registered_cadastral_premises USING btree (town_insee_code);


--
-- Name: registered_cadastral_premises_majic; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_premises_majic ON lexicon.registered_cadastral_premises USING btree (majic_number);


--
-- Name: registered_cadastral_premises_majic_dept; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_premises_majic_dept ON lexicon.registered_cadastral_premises USING btree (majic_number, department_code);


--
-- Name: registered_cadastral_premises_parcel_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_premises_parcel_id ON lexicon.registered_cadastral_premises USING btree (cadastral_parcel_id);


--
-- Name: registered_cadastral_premises_siren; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_premises_siren ON lexicon.registered_cadastral_premises USING btree (siren);


--
-- Name: registered_cadastral_prices_cadastral_parcel_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_cadastral_parcel_id ON lexicon.registered_cadastral_prices USING btree (cadastral_parcel_id);


--
-- Name: registered_cadastral_prices_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_centroid ON lexicon.registered_cadastral_prices USING gist (centroid);


--
-- Name: registered_cadastral_prices_city; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_city ON lexicon.registered_cadastral_prices USING btree (city);


--
-- Name: registered_cadastral_prices_department; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_department ON lexicon.registered_cadastral_prices USING btree (department);


--
-- Name: registered_cadastral_prices_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_id ON lexicon.registered_cadastral_prices USING btree (id);


--
-- Name: registered_cadastral_prices_mutation_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_mutation_id ON lexicon.registered_cadastral_prices USING btree (mutation_id);


--
-- Name: registered_cadastral_prices_postal_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cadastral_prices_postal_code ON lexicon.registered_cadastral_prices USING btree (postal_code);


--
-- Name: registered_cap_beneficiaries_commune; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_beneficiaries_commune ON lexicon.registered_cap_beneficiaries USING btree (commune);


--
-- Name: registered_cap_beneficiaries_siren; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_beneficiaries_siren ON lexicon.registered_cap_beneficiaries USING btree (siren);


--
-- Name: registered_cap_beneficiaries_year; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_beneficiaries_year ON lexicon.registered_cap_beneficiaries USING btree (year);


--
-- Name: registered_cap_subsidies_intervention_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_subsidies_intervention_code ON lexicon.registered_cap_subsidies USING btree (intervention_code);


--
-- Name: registered_cap_subsidies_siren; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_subsidies_siren ON lexicon.registered_cap_subsidies USING btree (siren);


--
-- Name: registered_cap_subsidies_siren_year; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_subsidies_siren_year ON lexicon.registered_cap_subsidies USING btree (siren, year);


--
-- Name: registered_cap_subsidies_year; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_cap_subsidies_year ON lexicon.registered_cap_subsidies USING btree (year);


--
-- Name: registered_enterprises_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_centroid ON lexicon.registered_enterprises USING gist (centroid);


--
-- Name: registered_enterprises_city; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_city ON lexicon.registered_enterprises USING btree (city);


--
-- Name: registered_enterprises_establishment_number; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_establishment_number ON lexicon.registered_enterprises USING btree (establishment_number);


--
-- Name: registered_enterprises_french_main_activity_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_french_main_activity_code ON lexicon.registered_enterprises USING btree (french_main_activity_code);


--
-- Name: registered_enterprises_insee_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_insee_code ON lexicon.registered_enterprises USING btree (insee_code);


--
-- Name: registered_enterprises_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_name ON lexicon.registered_enterprises USING btree (name);


--
-- Name: registered_enterprises_postal_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_postal_code ON lexicon.registered_enterprises USING btree (postal_code);


--
-- Name: registered_enterprises_siren; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_enterprises_siren ON lexicon.registered_enterprises USING btree (siren);


--
-- Name: registered_eu_market_prices_category; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_eu_market_prices_category ON lexicon.registered_eu_market_prices USING btree (category);


--
-- Name: registered_eu_market_prices_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_eu_market_prices_id ON lexicon.registered_eu_market_prices USING btree (id);


--
-- Name: registered_eu_market_prices_product_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_eu_market_prices_product_code ON lexicon.registered_eu_market_prices USING btree (product_code);


--
-- Name: registered_eu_market_prices_sector_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_eu_market_prices_sector_code ON lexicon.registered_eu_market_prices USING btree (sector_code);


--
-- Name: registered_graphic_parcels_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_graphic_parcels_centroid ON lexicon.registered_graphic_parcels USING gist (centroid);


--
-- Name: registered_graphic_parcels_city_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_graphic_parcels_city_name ON lexicon.registered_graphic_parcels USING btree (city_name);


--
-- Name: registered_graphic_parcels_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_graphic_parcels_id ON lexicon.registered_graphic_parcels USING btree (id);


--
-- Name: registered_graphic_parcels_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_graphic_parcels_shape ON lexicon.registered_graphic_parcels USING gist (shape);


--
-- Name: registered_hourly_weathers_average_temp; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hourly_weathers_average_temp ON lexicon.registered_hourly_weathers USING btree (average_temp);


--
-- Name: registered_hourly_weathers_max_wind_speed; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hourly_weathers_max_wind_speed ON lexicon.registered_hourly_weathers USING btree (max_wind_speed);


--
-- Name: registered_hourly_weathers_pressure; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hourly_weathers_pressure ON lexicon.registered_hourly_weathers USING btree (pressure);


--
-- Name: registered_hourly_weathers_rain; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hourly_weathers_rain ON lexicon.registered_hourly_weathers USING btree (rain);


--
-- Name: registered_hourly_weathers_started_at; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hourly_weathers_started_at ON lexicon.registered_hourly_weathers USING btree (started_at);


--
-- Name: registered_hourly_weathers_station_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hourly_weathers_station_id ON lexicon.registered_hourly_weathers USING btree (station_id);


--
-- Name: registered_hydrographic_items_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hydrographic_items_centroid ON lexicon.registered_hydrographic_items USING gist (centroid);


--
-- Name: registered_hydrographic_items_lines; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hydrographic_items_lines ON lexicon.registered_hydrographic_items USING gist (lines);


--
-- Name: registered_hydrographic_items_nature; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hydrographic_items_nature ON lexicon.registered_hydrographic_items USING btree (nature);


--
-- Name: registered_hydrographic_items_point; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hydrographic_items_point ON lexicon.registered_hydrographic_items USING gist (point);


--
-- Name: registered_hydrographic_items_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_hydrographic_items_shape ON lexicon.registered_hydrographic_items USING gist (shape);


--
-- Name: registered_msa_populations_insee_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_msa_populations_insee_code ON lexicon.registered_msa_populations USING btree (insee_code);


--
-- Name: registered_msa_populations_year; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_msa_populations_year ON lexicon.registered_msa_populations USING btree (year);


--
-- Name: registered_natural_zones_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_natural_zones_centroid ON lexicon.registered_natural_zones USING gist (centroid);


--
-- Name: registered_natural_zones_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_natural_zones_id ON lexicon.registered_natural_zones USING btree (id);


--
-- Name: registered_natural_zones_nature; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_natural_zones_nature ON lexicon.registered_natural_zones USING btree (nature);


--
-- Name: registered_natural_zones_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_natural_zones_shape ON lexicon.registered_natural_zones USING gist (shape);


--
-- Name: registered_phytosanitary_cropsets_crop_names; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_cropsets_crop_names ON lexicon.registered_phytosanitary_cropsets USING btree (crop_names);


--
-- Name: registered_phytosanitary_products_firm_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_products_firm_name ON lexicon.registered_phytosanitary_products USING btree (firm_name);


--
-- Name: registered_phytosanitary_products_france_maaid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_products_france_maaid ON lexicon.registered_phytosanitary_products USING btree (france_maaid);


--
-- Name: registered_phytosanitary_products_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_products_name ON lexicon.registered_phytosanitary_products USING btree (name);


--
-- Name: registered_phytosanitary_products_natures; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_products_natures ON lexicon.registered_phytosanitary_products USING btree (natures);


--
-- Name: registered_phytosanitary_products_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_products_reference_name ON lexicon.registered_phytosanitary_products USING btree (reference_name);


--
-- Name: registered_phytosanitary_risks_product_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_risks_product_id ON lexicon.registered_phytosanitary_risks USING btree (product_id);


--
-- Name: registered_phytosanitary_symbols_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_symbols_id ON lexicon.registered_phytosanitary_symbols USING btree (id);


--
-- Name: registered_phytosanitary_symbols_symbol_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_symbols_symbol_name ON lexicon.registered_phytosanitary_symbols USING btree (symbol_name);


--
-- Name: registered_phytosanitary_target_name_to_pfi_targets_ephy_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_target_name_to_pfi_targets_ephy_name ON lexicon.registered_phytosanitary_target_name_to_pfi_targets USING btree (ephy_name);


--
-- Name: registered_phytosanitary_usages_product_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_usages_product_id ON lexicon.registered_phytosanitary_usages USING btree (product_id);


--
-- Name: registered_phytosanitary_usages_species; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_phytosanitary_usages_species ON lexicon.registered_phytosanitary_usages USING btree (species);


--
-- Name: registered_postal_codes_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_postal_codes_centroid ON lexicon.registered_postal_codes USING gist (city_centroid);


--
-- Name: registered_postal_codes_city_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_postal_codes_city_name ON lexicon.registered_postal_codes USING btree (city_name);


--
-- Name: registered_postal_codes_country; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_postal_codes_country ON lexicon.registered_postal_codes USING btree (country);


--
-- Name: registered_postal_codes_postal_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_postal_codes_postal_code ON lexicon.registered_postal_codes USING btree (postal_code);


--
-- Name: registered_postal_codes_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_postal_codes_shape ON lexicon.registered_postal_codes USING gist (city_shape);


--
-- Name: registered_protected_water_zones_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_protected_water_zones_centroid ON lexicon.registered_protected_water_zones USING gist (centroid);


--
-- Name: registered_protected_water_zones_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_protected_water_zones_id ON lexicon.registered_protected_water_zones USING btree (id);


--
-- Name: registered_protected_water_zones_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_protected_water_zones_shape ON lexicon.registered_protected_water_zones USING gist (shape);


--
-- Name: registered_rica_holdings_data; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_holdings_data ON lexicon.registered_rica_holdings USING gin (data);


--
-- Name: registered_rica_holdings_ote_17; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_holdings_ote_17 ON lexicon.registered_rica_holdings USING btree (ote_17);


--
-- Name: registered_rica_holdings_ote_64; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_holdings_ote_64 ON lexicon.registered_rica_holdings USING btree (ote_64);


--
-- Name: registered_rica_holdings_region_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_holdings_region_code ON lexicon.registered_rica_holdings USING btree (region_code);


--
-- Name: registered_rica_holdings_year; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_holdings_year ON lexicon.registered_rica_holdings USING btree (year);


--
-- Name: registered_rica_modalities_variable_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_modalities_variable_code ON lexicon.registered_rica_modalities USING btree (variable_code);


--
-- Name: registered_rica_variables_code; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_rica_variables_code ON lexicon.registered_rica_variables USING btree (code);


--
-- Name: registered_seed_varieties_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_seed_varieties_id ON lexicon.registered_seed_varieties USING btree (id);


--
-- Name: registered_seed_varieties_id_specie; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_seed_varieties_id_specie ON lexicon.registered_seed_varieties USING btree (id_specie);


--
-- Name: registered_soil_available_water_capacities_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_soil_available_water_capacities_centroid ON lexicon.registered_soil_available_water_capacities USING gist (centroid);


--
-- Name: registered_soil_available_water_capacities_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_soil_available_water_capacities_id ON lexicon.registered_soil_available_water_capacities USING btree (id);


--
-- Name: registered_soil_available_water_capacities_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_soil_available_water_capacities_shape ON lexicon.registered_soil_available_water_capacities USING gist (shape);


--
-- Name: registered_soil_depths_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_soil_depths_centroid ON lexicon.registered_soil_depths USING gist (centroid);


--
-- Name: registered_soil_depths_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_soil_depths_id ON lexicon.registered_soil_depths USING btree (id);


--
-- Name: registered_soil_depths_shape; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_soil_depths_shape ON lexicon.registered_soil_depths USING gist (shape);


--
-- Name: registered_vine_varieties_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_vine_varieties_id ON lexicon.registered_vine_varieties USING btree (id);


--
-- Name: registered_weather_stations_centroid; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_weather_stations_centroid ON lexicon.registered_weather_stations USING gist (centroid);


--
-- Name: registered_weather_stations_country; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_weather_stations_country ON lexicon.registered_weather_stations USING btree (country);


--
-- Name: registered_weather_stations_country_zone; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_weather_stations_country_zone ON lexicon.registered_weather_stations USING btree (country_zone);


--
-- Name: registered_weather_stations_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX registered_weather_stations_reference_name ON lexicon.registered_weather_stations USING btree (reference_name);


--
-- Name: technical_sequences_family; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_sequences_family ON lexicon.technical_sequences USING btree (family);


--
-- Name: technical_sequences_production_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_sequences_production_reference_name ON lexicon.technical_sequences USING btree (production_reference_name);


--
-- Name: technical_sequences_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_sequences_reference_name ON lexicon.technical_sequences USING btree (reference_name);


--
-- Name: technical_workflow_procedure_items_procedure_reference; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflow_procedure_items_procedure_reference ON lexicon.technical_workflow_procedure_items USING btree (procedure_reference);


--
-- Name: technical_workflow_procedure_items_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflow_procedure_items_reference_name ON lexicon.technical_workflow_procedure_items USING btree (reference_name);


--
-- Name: technical_workflow_procedure_items_technical_workflow_pro_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflow_procedure_items_technical_workflow_pro_id ON lexicon.technical_workflow_procedure_items USING btree (technical_workflow_procedure_id);


--
-- Name: technical_workflow_sequences_technical_sequence_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflow_sequences_technical_sequence_id ON lexicon.technical_workflow_sequences USING btree (technical_sequence_id);


--
-- Name: technical_workflow_sequences_technical_workflow_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflow_sequences_technical_workflow_id ON lexicon.technical_workflow_sequences USING btree (technical_workflow_id);


--
-- Name: technical_workflows_family; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflows_family ON lexicon.technical_workflows USING btree (family);


--
-- Name: technical_workflows_procedures_procedure_reference; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflows_procedures_procedure_reference ON lexicon.technical_workflow_procedures USING btree (procedure_reference);


--
-- Name: technical_workflows_procedures_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflows_procedures_reference_name ON lexicon.technical_workflow_procedures USING btree (reference_name);


--
-- Name: technical_workflows_procedures_technical_workflow_id; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflows_procedures_technical_workflow_id ON lexicon.technical_workflow_procedures USING btree (technical_workflow_id);


--
-- Name: technical_workflows_production_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflows_production_reference_name ON lexicon.technical_workflows USING btree (production_reference_name);


--
-- Name: technical_workflows_reference_name; Type: INDEX; Schema: lexicon; Owner: -
--

CREATE INDEX technical_workflows_reference_name ON lexicon.technical_workflows USING btree (reference_name);


