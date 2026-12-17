SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;


--
-- Name: EXTENSION postgis; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION postgis IS 'PostGIS geometry and geography spatial types and functions';


--
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- Name: EXTENSION unaccent; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';


--
-- Name: appointment_request_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.appointment_request_status AS ENUM (
    'pending',
    'accepted',
    'rejected',
    'cancelled'
);


--
-- Name: immutable_unaccent(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_unaccent(text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    RETURN public.unaccent('public.unaccent'::regdictionary, $1);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: appointment_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointment_requests (
    id bigint NOT NULL,
    patient_id bigint NOT NULL,
    nutritionist_id bigint NOT NULL,
    service_id bigint NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone NOT NULL,
    status public.appointment_request_status DEFAULT 'pending'::public.appointment_request_status NOT NULL,
    answered_at timestamp with time zone,
    notified_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    locale character varying DEFAULT 'en'::character varying NOT NULL,
    CONSTRAINT appointment_requests_answered_at_matches_status CHECK (((answered_at IS NOT NULL) = (status = ANY (ARRAY['accepted'::public.appointment_request_status, 'rejected'::public.appointment_request_status])))),
    CONSTRAINT appointment_requests_ends_after_start CHECK ((ends_at > starts_at)),
    CONSTRAINT appointment_requests_locale_known CHECK (((locale)::text = ANY ((ARRAY['en'::character varying, 'pt'::character varying])::text[])))
);


--
-- Name: appointment_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.appointment_requests_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: appointment_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.appointment_requests_id_seq OWNED BY public.appointment_requests.id;


--
-- Name: ar_internal_metadata; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ar_internal_metadata (
    key character varying NOT NULL,
    value character varying,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


--
-- Name: locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.locations (
    id bigint NOT NULL,
    name character varying,
    address character varying NOT NULL,
    city character varying NOT NULL,
    coords public.geography(Point,4326) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


--
-- Name: locations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.locations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: locations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.locations_id_seq OWNED BY public.locations.id;


--
-- Name: nutritionists; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nutritionists (
    id bigint NOT NULL,
    name character varying NOT NULL,
    title character varying NOT NULL,
    license_number character varying NOT NULL,
    avatar_url character varying,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


--
-- Name: nutritionists_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.nutritionists_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: nutritionists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.nutritionists_id_seq OWNED BY public.nutritionists.id;


--
-- Name: patients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patients (
    id bigint NOT NULL,
    name character varying NOT NULL,
    email character varying NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


--
-- Name: patients_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.patients_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: patients_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.patients_id_seq OWNED BY public.patients.id;


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    version character varying NOT NULL
);


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.services (
    id bigint NOT NULL,
    nutritionist_id bigint NOT NULL,
    location_id bigint NOT NULL,
    name character varying NOT NULL,
    price_cents integer NOT NULL,
    currency character varying DEFAULT 'EUR'::character varying NOT NULL,
    duration_minutes integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT services_duration_minutes_positive CHECK ((duration_minutes > 0)),
    CONSTRAINT services_price_cents_non_negative CHECK ((price_cents >= 0))
);


--
-- Name: services_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.services_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: services_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.services_id_seq OWNED BY public.services.id;


--
-- Name: appointment_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests ALTER COLUMN id SET DEFAULT nextval('public.appointment_requests_id_seq'::regclass);


--
-- Name: locations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations ALTER COLUMN id SET DEFAULT nextval('public.locations_id_seq'::regclass);


--
-- Name: nutritionists id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nutritionists ALTER COLUMN id SET DEFAULT nextval('public.nutritionists_id_seq'::regclass);


--
-- Name: patients id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients ALTER COLUMN id SET DEFAULT nextval('public.patients_id_seq'::regclass);


--
-- Name: services id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services ALTER COLUMN id SET DEFAULT nextval('public.services_id_seq'::regclass);


--
-- Name: appointment_requests appointment_requests_no_overlapping_accepted; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests
    ADD CONSTRAINT appointment_requests_no_overlapping_accepted EXCLUDE USING gist (nutritionist_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&) WHERE ((status = 'accepted'::public.appointment_request_status));


--
-- Name: appointment_requests appointment_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests
    ADD CONSTRAINT appointment_requests_pkey PRIMARY KEY (id);


--
-- Name: ar_internal_metadata ar_internal_metadata_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ar_internal_metadata
    ADD CONSTRAINT ar_internal_metadata_pkey PRIMARY KEY (key);


--
-- Name: locations locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.locations
    ADD CONSTRAINT locations_pkey PRIMARY KEY (id);


--
-- Name: nutritionists nutritionists_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nutritionists
    ADD CONSTRAINT nutritionists_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: idx_on_nutritionist_id_status_starts_at_b75b60395a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_on_nutritionist_id_status_starts_at_b75b60395a ON public.appointment_requests USING btree (nutritionist_id, status, starts_at);


--
-- Name: index_appointment_requests_on_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_appointment_requests_on_patient_id ON public.appointment_requests USING btree (patient_id);


--
-- Name: index_appointment_requests_on_service_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_appointment_requests_on_service_id ON public.appointment_requests USING btree (service_id);


--
-- Name: index_appointment_requests_one_pending_per_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_appointment_requests_one_pending_per_patient ON public.appointment_requests USING btree (patient_id) WHERE (status = 'pending'::public.appointment_request_status);


--
-- Name: index_locations_on_address_and_city; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_locations_on_address_and_city ON public.locations USING btree (address, city);


--
-- Name: index_locations_on_coords; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_locations_on_coords ON public.locations USING gist (coords);


--
-- Name: index_nutritionists_on_license_number; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_nutritionists_on_license_number ON public.nutritionists USING btree (license_number);


--
-- Name: index_nutritionists_on_unaccent_name_trgm; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_nutritionists_on_unaccent_name_trgm ON public.nutritionists USING gin (public.immutable_unaccent((name)::text) public.gin_trgm_ops);


--
-- Name: index_patients_on_email; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_patients_on_email ON public.patients USING btree (email);


--
-- Name: index_services_on_id_and_nutritionist_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_services_on_id_and_nutritionist_id ON public.services USING btree (id, nutritionist_id);


--
-- Name: index_services_on_location_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_services_on_location_id ON public.services USING btree (location_id);


--
-- Name: index_services_on_nutritionist_id_and_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX index_services_on_nutritionist_id_and_name ON public.services USING btree (nutritionist_id, name);


--
-- Name: index_services_on_unaccent_name_trgm; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX index_services_on_unaccent_name_trgm ON public.services USING gin (public.immutable_unaccent((name)::text) public.gin_trgm_ops);


--
-- Name: appointment_requests appointment_requests_service_matches_nutritionist; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests
    ADD CONSTRAINT appointment_requests_service_matches_nutritionist FOREIGN KEY (service_id, nutritionist_id) REFERENCES public.services(id, nutritionist_id);


--
-- Name: appointment_requests fk_rails_0db193f243; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests
    ADD CONSTRAINT fk_rails_0db193f243 FOREIGN KEY (nutritionist_id) REFERENCES public.nutritionists(id);


--
-- Name: appointment_requests fk_rails_111b9883c8; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests
    ADD CONSTRAINT fk_rails_111b9883c8 FOREIGN KEY (service_id) REFERENCES public.services(id);


--
-- Name: appointment_requests fk_rails_6f61fd3ac1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_requests
    ADD CONSTRAINT fk_rails_6f61fd3ac1 FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: services fk_rails_7068b89131; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT fk_rails_7068b89131 FOREIGN KEY (location_id) REFERENCES public.locations(id);


--
-- Name: services fk_rails_b19433005f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT fk_rails_b19433005f FOREIGN KEY (nutritionist_id) REFERENCES public.nutritionists(id);


--
-- PostgreSQL database dump complete
--

SET search_path TO "$user", public;

INSERT INTO "schema_migrations" (version) VALUES
('20261217120000'),
('20261217100000'),
('20261216110200'),
('20261216110100'),
('20261216110000'),
('20261216100000'),
('20261215140000'),
('20261215100457'),
('20261215100424'),
('20261214160000'),
('20261214142521'),
('20261214142322'),
('20261214141543'),
('20261214122633');

