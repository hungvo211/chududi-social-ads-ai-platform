-- Disposable prototype only. Run in an empty PostgreSQL 16+ database.
BEGIN;
CREATE SCHEMA core;
CREATE SCHEMA identity;
REVOKE ALL ON SCHEMA core, identity FROM PUBLIC;

CREATE TABLE core.organizations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (btrim(name) <> ''),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE core.tenants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES core.organizations(id),
    slug text NOT NULL CHECK (slug ~ '^[a-z0-9][a-z0-9-]*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, slug)
);
CREATE TABLE core.properties (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES core.tenants(id),
    code text NOT NULL CHECK (btrim(code) <> ''),
    name text NOT NULL CHECK (btrim(name) <> ''),
    country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
    currency_code text NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$'),
    timezone text NOT NULL CHECK (btrim(timezone) <> ''),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, code)
);
CREATE TABLE core.users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name text NOT NULL CHECK (btrim(display_name) <> ''),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','archived')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE core.auth_identities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES core.users(id),
    issuer text NOT NULL CHECK (btrim(issuer) <> ''),
    subject text NOT NULL CHECK (btrim(subject) <> ''),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (issuer, subject)
);
CREATE TABLE core.memberships (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES core.tenants(id),
    user_id uuid NOT NULL REFERENCES core.users(id),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','revoked')),
    valid_from timestamptz NOT NULL DEFAULT now(),
    valid_until timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (valid_until IS NULL OR valid_until > valid_from),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, user_id)
);
CREATE INDEX memberships_user_idx ON core.memberships(user_id);
CREATE TABLE core.roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES core.tenants(id),
    code text NOT NULL CHECK (btrim(code) <> ''),
    name text NOT NULL CHECK (btrim(name) <> ''),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, code)
);
CREATE TABLE core.permissions (
    code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_.-]*$'),
    description text NOT NULL
);
CREATE TABLE core.role_permissions (
    tenant_id uuid NOT NULL,
    role_id uuid NOT NULL,
    permission_code text NOT NULL REFERENCES core.permissions(code),
    PRIMARY KEY (tenant_id, role_id, permission_code),
    FOREIGN KEY (tenant_id, role_id) REFERENCES core.roles(tenant_id, id)
);
CREATE TABLE core.membership_grants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    membership_id uuid NOT NULL,
    role_id uuid NOT NULL,
    property_id uuid, -- NULL is an explicit tenant-wide grant, not missing data
    valid_from timestamptz NOT NULL DEFAULT now(),
    valid_until timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (valid_until IS NULL OR valid_until > valid_from),
    FOREIGN KEY (tenant_id, membership_id) REFERENCES core.memberships(tenant_id, id),
    FOREIGN KEY (tenant_id, role_id) REFERENCES core.roles(tenant_id, id),
    FOREIGN KEY (tenant_id, property_id) REFERENCES core.properties(tenant_id, id),
    UNIQUE NULLS NOT DISTINCT (tenant_id, membership_id, role_id, property_id)
);
CREATE INDEX membership_grants_role_idx ON core.membership_grants(tenant_id, role_id);
CREATE INDEX membership_grants_property_idx ON core.membership_grants(tenant_id, property_id);
CREATE TABLE identity.connections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES core.tenants(id),
    provider text NOT NULL CHECK (provider ~ '^[a-z][a-z0-9_.-]*$'),
    secret_ref text NOT NULL CHECK (btrim(secret_ref) <> ''),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','revoked','error')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id, provider)
);
CREATE TABLE identity.external_accounts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    connection_id uuid NOT NULL,
    provider text NOT NULL,
    account_kind text NOT NULL CHECK (btrim(account_kind) <> ''),
    external_namespace text NOT NULL CHECK (btrim(external_namespace) <> ''),
    external_id text NOT NULL CHECK (btrim(external_id) <> ''),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked','error')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (provider, account_kind, external_namespace, external_id),
    FOREIGN KEY (tenant_id, connection_id, provider)
      REFERENCES identity.connections(tenant_id, id, provider)
);
CREATE INDEX external_accounts_connection_idx ON identity.external_accounts(tenant_id, connection_id, provider);
CREATE TABLE identity.account_properties (
    tenant_id uuid NOT NULL,
    account_id uuid NOT NULL,
    property_id uuid NOT NULL,
    is_default_message_route boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, account_id, property_id),
    FOREIGN KEY (tenant_id, account_id) REFERENCES identity.external_accounts(tenant_id, id),
    FOREIGN KEY (tenant_id, property_id) REFERENCES core.properties(tenant_id, id)
);
CREATE UNIQUE INDEX account_one_default_route_idx
    ON identity.account_properties(tenant_id, account_id)
    WHERE is_default_message_route;
CREATE INDEX account_properties_property_idx ON identity.account_properties(tenant_id, property_id);
CREATE TABLE identity.property_external_refs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    property_id uuid NOT NULL,
    source_system text NOT NULL CHECK (btrim(source_system) <> ''),
    external_namespace text NOT NULL CHECK (btrim(external_namespace) <> ''),
    external_id text NOT NULL CHECK (btrim(external_id) <> ''),
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, property_id) REFERENCES core.properties(tenant_id, id),
    UNIQUE (tenant_id, source_system, external_namespace, external_id)
);
CREATE INDEX property_external_refs_property_idx ON identity.property_external_refs(tenant_id, property_id);

CREATE FUNCTION core.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
    NEW.updated_at := statement_timestamp();
    RETURN NEW;
END;
$$;
DO $$
DECLARE t regclass;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'core.organizations'::regclass,'core.tenants'::regclass,'core.properties'::regclass,
        'core.users'::regclass,'core.memberships'::regclass,'identity.connections'::regclass,
        'identity.external_accounts'::regclass]
    LOOP
        EXECUTE format('CREATE TRIGGER touch_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION core.set_updated_at()', t);
    END LOOP;
END
$$;

-- Trusted backend scope only. Empty string after SET LOCAL reset is treated as NULL.
CREATE FUNCTION core.scope_tenant_id() RETURNS uuid
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
SELECT nullif(current_setting('chududi.tenant_id', true), '')::uuid
$$;
CREATE FUNCTION core.scope_property_id() RETURNS uuid
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
SELECT nullif(current_setting('chududi.property_id', true), '')::uuid
$$;
CREATE FUNCTION core.scope_all_properties() RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
SELECT coalesce(current_setting('chududi.all_properties', true) = 'true', false)
$$;

-- Default-deny on protected catalogs; no runtime policies or grants for them yet.
DO $$
DECLARE t regclass;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'core.organizations'::regclass,'core.tenants'::regclass,'core.properties'::regclass,
        'core.users'::regclass,'core.auth_identities'::regclass,'core.memberships'::regclass,
        'core.roles'::regclass,'core.permissions'::regclass,'core.role_permissions'::regclass,
        'core.membership_grants'::regclass,'identity.connections'::regclass,
        'identity.external_accounts'::regclass,'identity.account_properties'::regclass,
        'identity.property_external_refs'::regclass]
    LOOP
        EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', t);
    END LOOP;
END
$$;

CREATE POLICY tenant_scope_read ON core.tenants FOR SELECT
USING (id = core.scope_tenant_id() AND status = 'active'
       AND (core.scope_all_properties() OR core.scope_property_id() IS NOT NULL));
CREATE POLICY property_scope_read ON core.properties FOR SELECT
USING (tenant_id = core.scope_tenant_id() AND status = 'active'
       AND EXISTS (SELECT 1 FROM core.tenants t WHERE t.id = core.properties.tenant_id)
       AND (core.scope_all_properties() OR id = core.scope_property_id()));

-- No INSERT/UPDATE/DELETE policies. Deployment provisioning roles intentionally absent.
REVOKE ALL ON ALL TABLES IN SCHEMA core, identity FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA core FROM PUBLIC;
COMMIT;
