\getenv app_password POSTGRES_APP_PASSWORD

DO $$
BEGIN
  IF CURRENT_USER = 'aedi_app' THEN
    RAISE EXCEPTION 'Ejecuta la inicialización con el propietario del esquema, no con aedi_app.';
  END IF;
END
$$;

SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'aedi_app') AS create_app_role \gset
\if :create_app_role
CREATE ROLE aedi_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
\endif

ALTER ROLE aedi_app WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD :'app_password';
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO aedi_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO aedi_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO aedi_app;

-- Apply future migrations as the same owner so their tables inherit these grants.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO aedi_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE ON SEQUENCES TO aedi_app;
