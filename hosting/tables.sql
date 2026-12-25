-- Udupi Darshana on SQL Server (Azure SQL Database, SQL Server 2016 or newer).
-- The server runs this by itself when it starts; running it again changes nothing.
IF OBJECT_ID('dbo.users') IS NULL CREATE TABLE dbo.users (
  id uniqueidentifier NOT NULL CONSTRAINT pk_users PRIMARY KEY,
  email nvarchar(254) NOT NULL CONSTRAINT uq_users_email UNIQUE,
  name nvarchar(60) NULL,
  created_at datetime2 NOT NULL CONSTRAINT df_users_created DEFAULT sysutcdatetime());
IF COL_LENGTH('dbo.users', 'name') IS NULL ALTER TABLE dbo.users ADD name nvarchar(60) NULL;
IF OBJECT_ID('dbo.login_codes') IS NULL CREATE TABLE dbo.login_codes (
  email nvarchar(254) NOT NULL CONSTRAINT pk_login_codes PRIMARY KEY,
  code_hash char(64) NOT NULL, sent_at bigint NOT NULL, tries int NOT NULL, hour_start bigint NOT NULL, hour_count int NOT NULL);
IF OBJECT_ID('dbo.sessions') IS NULL CREATE TABLE dbo.sessions (
  token_hash char(64) NOT NULL CONSTRAINT pk_sessions PRIMARY KEY,
  user_id uniqueidentifier NOT NULL CONSTRAINT fk_sessions_user REFERENCES dbo.users(id) ON DELETE CASCADE,
  expires_at bigint NOT NULL);
IF OBJECT_ID('dbo.user_items') IS NULL CREATE TABLE dbo.user_items (
  user_id uniqueidentifier NOT NULL CONSTRAINT fk_items_user REFERENCES dbo.users(id) ON DELETE CASCADE,
  id varchar(90) NOT NULL, body nvarchar(max) NULL, edited bigint NOT NULL, gone bit NOT NULL,
  CONSTRAINT pk_user_items PRIMARY KEY (user_id, id));
