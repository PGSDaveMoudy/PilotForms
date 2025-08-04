-- Database initialization script
-- This script will run when the PostgreSQL container starts

-- Create the database if it doesn't exist
CREATE DATABASE pilotforms;

-- Create the user if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_user WHERE usename = 'pilotforms') THEN
        CREATE USER pilotforms WITH PASSWORD 'pilotforms_password_123!';
    END IF;
END
$$;

-- Grant all privileges on the database to the user
GRANT ALL PRIVILEGES ON DATABASE pilotforms TO pilotforms;