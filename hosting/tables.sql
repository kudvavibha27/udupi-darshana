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

-- Everything you add yourself: places, events, traditions, food, hotels, homestays, taxis and so on. Only id, kind and name are needed; id fills itself.
-- show = 0 hides a row. region says which district it belongs to, so other districts can live in the same table.
IF OBJECT_ID('dbo.content') IS NULL CREATE TABLE dbo.content (
  id int IDENTITY(1,1) NOT NULL CONSTRAINT pk_content PRIMARY KEY,
  show bit NOT NULL CONSTRAINT df_content_show DEFAULT 1,
  region nvarchar(40) NOT NULL CONSTRAINT df_content_region DEFAULT N'udupi',
  kind nvarchar(20) NOT NULL, type nvarchar(30) NULL, name nvarchar(120) NOT NULL, name_kn nvarchar(120) NULL,
  about nvarchar(400) NULL, story nvarchar(4000) NULL, tip nvarchar(600) NULL,
  area nvarchar(120) NULL, taluk nvarchar(40) NULL, lat float NULL, lng float NULL,
  phone nvarchar(20) NULL, whatsapp nvarchar(20) NULL, website nvarchar(400) NULL, photo nvarchar(600) NULL, photo_by nvarchar(80) NULL,
  price int NULL, diet nvarchar(12) NULL, date_from date NULL, date_to date NULL, when_text nvarchar(80) NULL,
  sort int NOT NULL CONSTRAINT df_content_sort DEFAULT 100);
