-- Run after schema.sql in a fresh disposable DB as bootstrap superuser.
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO core.organizations(id,name) VALUES
 ('00000000-0000-0000-0000-000000000001','Synthetic A'),
 ('00000000-0000-0000-0000-000000000002','Synthetic B');
INSERT INTO core.tenants(id,organization_id,slug,name) VALUES
 ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','a','Workspace A'),
 ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002','b','Workspace B');
INSERT INTO core.properties(id,tenant_id,code,name,country_code,currency_code,timezone) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','a1','Property A1','VN','VND','Asia/Ho_Chi_Minh'),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','a2','Property A2','VN','VND','Asia/Ho_Chi_Minh'),
 ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','b1','Property B1','VN','VND','Asia/Ho_Chi_Minh');
INSERT INTO core.users(id,display_name) VALUES
 ('30000000-0000-0000-0000-000000000001','Test User');
INSERT INTO core.auth_identities(user_id,issuer,subject) VALUES
 ('30000000-0000-0000-0000-000000000001','https://example.invalid','subject-test');
INSERT INTO core.memberships(id,tenant_id,user_id) VALUES
 ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001');
INSERT INTO core.roles(id,tenant_id,code,name) VALUES
 ('50000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','viewer','Viewer A'),
 ('50000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','viewer','Viewer B');
INSERT INTO core.permissions(code,description) VALUES ('property.read','View permitted property');
INSERT INTO core.role_permissions(tenant_id,role_id,permission_code) VALUES
 ('10000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','property.read');
INSERT INTO core.membership_grants(tenant_id,membership_id,role_id,property_id) VALUES
 ('10000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001',NULL);
INSERT INTO identity.connections(id,tenant_id,provider,secret_ref) VALUES
 ('60000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','meta','fixture-reference-a'),
 ('60000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','meta','fixture-reference-b');
INSERT INTO identity.external_accounts(id,tenant_id,connection_id,provider,account_kind,external_namespace,external_id) VALUES
 ('70000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001','meta','page','global','synthetic-page-a');
INSERT INTO identity.account_properties(tenant_id,account_id,property_id,is_default_message_route) VALUES
 ('10000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',true);
INSERT INTO identity.property_external_refs(tenant_id,property_id,source_system,external_namespace,external_id) VALUES
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','innsync','fixture','synthetic-property-a');

DO $$
BEGIN
    -- Cross-tenant role assignment must fail.
    BEGIN
        INSERT INTO core.membership_grants(tenant_id,membership_id,role_id)
        VALUES ('10000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000002');
        RAISE EXCEPTION 'cross-tenant grant accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    -- Cross-tenant property assignment must fail.
    BEGIN
        INSERT INTO core.membership_grants(tenant_id,membership_id,role_id,property_id)
        VALUES ('10000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003');
        RAISE EXCEPTION 'cross-tenant property grant accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO core.membership_grants(tenant_id,membership_id,role_id)
        VALUES ('10000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001');
        RAISE EXCEPTION 'duplicate tenant-wide grant accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO core.auth_identities(user_id,issuer,subject)
        VALUES ('30000000-0000-0000-0000-000000000001','https://example.invalid','subject-test');
        RAISE EXCEPTION 'duplicate authentication identity accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO identity.external_accounts(tenant_id,connection_id,provider,account_kind,external_namespace,external_id)
        VALUES ('10000000-0000-0000-0000-000000000002','60000000-0000-0000-0000-000000000001','meta','page','global','different-page');
        RAISE EXCEPTION 'foreign-tenant connection accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO identity.external_accounts(tenant_id,connection_id,provider,account_kind,external_namespace,external_id)
        VALUES ('10000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001','tiktok','page','global','different-page');
        RAISE EXCEPTION 'provider mismatch accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO identity.external_accounts(tenant_id,connection_id,provider,account_kind,external_namespace,external_id)
        VALUES ('10000000-0000-0000-0000-000000000002','60000000-0000-0000-0000-000000000002','meta','page','global','synthetic-page-a');
        RAISE EXCEPTION 'cross-tenant duplicate asset accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO identity.account_properties(tenant_id,account_id,property_id)
        VALUES ('10000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003');
        RAISE EXCEPTION 'cross-tenant account/property mapping accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO identity.account_properties(tenant_id,account_id,property_id,is_default_message_route)
        VALUES ('10000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002',true);
        RAISE EXCEPTION 'ambiguous default route accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO identity.property_external_refs(tenant_id,property_id,source_system,external_namespace,external_id)
        VALUES ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003','innsync','fixture','other');
        RAISE EXCEPTION 'cross-tenant property reference accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
END
$$;

-- Synthetic only. Never use a table owner or superuser as the app runtime.
CREATE ROLE chududi_smoke_reader NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
GRANT USAGE ON SCHEMA core TO chududi_smoke_reader;
GRANT SELECT ON core.tenants, core.properties TO chududi_smoke_reader;
GRANT EXECUTE ON FUNCTION core.scope_tenant_id(),core.scope_property_id(),core.scope_all_properties() TO chududi_smoke_reader;
SET LOCAL ROLE chududi_smoke_reader;
DO $$
BEGIN
    IF (SELECT count(*) FROM core.tenants) <> 0 OR
       (SELECT count(*) FROM core.properties) <> 0 THEN
        RAISE EXCEPTION 'unscoped reader saw data';
    END IF;
    IF has_table_privilege(current_user,'core.memberships','SELECT') OR
       has_table_privilege(current_user,'core.properties','INSERT') OR
       has_table_privilege(current_user,'core.properties','UPDATE') OR
       has_table_privilege(current_user,'core.properties','DELETE') OR
       has_table_privilege(current_user,'core.properties','TRUNCATE') THEN
        RAISE EXCEPTION 'reader unexpectedly has protected catalog or write privileges';
    END IF;
    IF has_schema_privilege(current_user,'identity','USAGE') THEN
        RAISE EXCEPTION 'reader unexpectedly has identity schema access';
    END IF;
END
$$;
SELECT set_config('chududi.tenant_id','10000000-0000-0000-0000-000000000001',true);
DO $$
BEGIN
    IF (SELECT count(*) FROM core.properties) <> 0 OR
       (SELECT count(*) FROM core.tenants) <> 0 THEN
        RAISE EXCEPTION 'tenant alone granted an unverified property scope';
    END IF;
END
$$;
SELECT set_config('chududi.property_id','20000000-0000-0000-0000-000000000001',true);
DO $$
BEGIN
    IF (SELECT count(*) FROM core.tenants) <> 1 OR
       (SELECT count(*) FROM core.properties) <> 1 OR
       NOT EXISTS (SELECT 1 FROM core.properties WHERE code='a1') THEN
        RAISE EXCEPTION 'property-scoped reads invalid';
    END IF;
END
$$;
SELECT set_config('chududi.property_id','20000000-0000-0000-0000-000000000003',true);
DO $$
BEGIN
    IF (SELECT count(*) FROM core.properties) <> 0 THEN
        RAISE EXCEPTION 'mismatched tenant and property leaked data';
    END IF;
END
$$;
SELECT set_config('chududi.property_id','',true);
SELECT set_config('chududi.all_properties','true',true);
DO $$
BEGIN
    IF (SELECT count(*) FROM core.properties) <> 2 OR
       EXISTS (SELECT 1 FROM core.properties WHERE code='b1') THEN
        RAISE EXCEPTION 'tenant-wide read escaped tenant';
    END IF;
    BEGIN
        UPDATE core.properties SET name='Forbidden';
        RAISE EXCEPTION 'reader update unexpectedly succeeded';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END
$$;
ROLLBACK;

DO $$
BEGIN
    IF nullif(current_setting('chududi.tenant_id',true),'') IS NOT NULL OR
       nullif(current_setting('chududi.property_id',true),'') IS NOT NULL OR
       nullif(current_setting('chududi.all_properties',true),'') IS NOT NULL THEN
        RAISE EXCEPTION 'transaction scope leaked';
    END IF;
END
$$;
\echo 'Shared Core smoke checks passed.'
