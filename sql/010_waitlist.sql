-- Shared waitlist for Jabble products. Wiggle and Snapnotch ship this same file.
--
-- Import once into the MySQL database Bondi already uses:
-- hPanel → Databases → phpMyAdmin → that database → Import → this file.
-- Works on MySQL 8 and MariaDB 10.6+. Running it again does nothing if the tables exist.
--
-- This does not change Bondi's `signups` table. That table is one row per email, and Bondi's
-- admin and the public count read every row. A product column there would mix Wiggle and
-- Snapnotch into Bondi's list, or change how Bondi updates a repeat email.
--
-- `waitlist` follows the signups columns from sql/004_signups.sql, 005_signup_page.sql,
-- 006_privacy.sql and 008_signup_via.sql, plus `product`. `page` is wider than Bondi's
-- VARCHAR(20), which only holds "home" or "beta", so a page path fits.
-- One person can join more than one product: the unique key is (product, email).
-- Wiggle writes product = 'wiggle'. Snapnotch writes product = 'snapnotch'.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS waitlist (
    id              INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product         VARCHAR(32)   NOT NULL,              -- 'wiggle', 'snapnotch'
    email           VARCHAR(254)  NOT NULL,
    name            VARCHAR(100)  NOT NULL,
    ip              VARCHAR(45)   NOT NULL,              -- IPv4 or IPv6
    country         CHAR(2)       NULL,                  -- ISO 3166 code; NULL when unknown
    country_source  ENUM('ip', 'timezone') NULL,
    time_zone       VARCHAR(64)   NULL,                  -- as the browser reported it, e.g. America/Toronto
    page            VARCHAR(200)  NOT NULL DEFAULT '',   -- path, or Bondi's 'home' / 'beta'
    via             VARCHAR(40)   NULL,                  -- invite short name, when there is one
    unsubscribed_at DATETIME      NULL,
    created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME      NULL,
    UNIQUE KEY uq_waitlist_product_email (product, email),
    KEY ix_waitlist_product_created (product, created_at),
    KEY ix_waitlist_country (country)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sign-up attempts per address per hour. Separate from Bondi's rate_limits table.
CREATE TABLE IF NOT EXISTS waitlist_rate_limits (
    bucket        VARCHAR(100)  NOT NULL,                -- e.g. 'wiggle:<ip hash>'
    window_start  DATETIME      NOT NULL,
    hits          INT UNSIGNED  NOT NULL DEFAULT 0,
    PRIMARY KEY (bucket, window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
