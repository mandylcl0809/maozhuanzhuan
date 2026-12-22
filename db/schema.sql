-- 毛轉轉 — 資料庫結構（相容 MySQL 8 / MariaDB 10.x）
-- ------------------------------------------------------------
-- 兩種用法：
--   A. 預設 docker-compose.yml：由 MySQL 容器首次啟動時自動執行
--      （掛載到 /docker-entrypoint-initdb.d）
--   B. 已有 MySQL/MariaDB：手動執行
--      mysql -u root maozhuanzhuan < db/schema.sql
--
-- 字元集用 utf8mb4，支援繁體中文同 emoji
-- 索引不用 DESC，相容舊版 MariaDB（Synology 套件可能不是最新版）
-- 全部用 IF NOT EXISTS，重複執行安全

CREATE DATABASE IF NOT EXISTS maozhuanzhuan
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE maozhuanzhuan;

-- 會員／卖家資料
CREATE TABLE IF NOT EXISTS profiles (
  id            CHAR(36) NOT NULL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name  VARCHAR(40)  NOT NULL,
  avatar_url    VARCHAR(512) NULL,
  whatsapp      VARCHAR(20)  NULL,
  wechat_id     VARCHAR(60)  NULL,
  district      VARCHAR(40)  NULL,
  bio           VARCHAR(200) NULL,
  is_verified   TINYINT(1)   NOT NULL DEFAULT 0,
  rating_avg    DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  rating_count  INT          NOT NULL DEFAULT 0,
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_profiles_display_name (display_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 刊登物品
CREATE TABLE IF NOT EXISTS listings (
  id          CHAR(36) NOT NULL PRIMARY KEY,
  seller_id   CHAR(36) NOT NULL,
  buyer_id    CHAR(36) NULL,
  title       VARCHAR(80) NOT NULL,
  description VARCHAR(1000) NULL,
  price       INT NOT NULL DEFAULT 0,
  pet_type    ENUM('dog','cat','small') NOT NULL,
  category    ENUM('用品','食品','玩具','出行','家居') NOT NULL,
  condition   ENUM('new','like_new','good') NOT NULL,
  district    VARCHAR(40) NOT NULL,
  images      JSON NULL,
  whatsapp    VARCHAR(20) NULL,
  wechat_id   VARCHAR(60) NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'active',
  view_count  INT NOT NULL DEFAULT 0,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_listings_status_created (status, created_at),
  INDEX idx_listings_seller (seller_id, status),
  INDEX idx_listings_buyer (buyer_id, status),
  INDEX idx_listings_title (title),
  CONSTRAINT fk_listings_seller FOREIGN KEY (seller_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_listings_buyer  FOREIGN KEY (buyer_id)  REFERENCES profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 交易評價（同一筆交易、同一評價人、同一方向只可評一次）
CREATE TABLE IF NOT EXISTS reviews (
  id           CHAR(36) NOT NULL PRIMARY KEY,
  listing_id   CHAR(36) NOT NULL,
  reviewer_id  CHAR(36) NOT NULL,
  reviewee_id  CHAR(36) NOT NULL,
  rating       TINYINT NOT NULL,
  comment      VARCHAR(300) NULL,
  direction    ENUM('buyer_to_seller','seller_to_buyer') NOT NULL,
  created_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uk_review_once (listing_id, reviewer_id, direction),
  INDEX idx_reviews_reviewee (reviewee_id, created_at),
  INDEX idx_reviews_listing (listing_id),
  CONSTRAINT fk_reviews_listing  FOREIGN KEY (listing_id)  REFERENCES listings(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_reviewee FOREIGN KEY (reviewee_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 舉報
CREATE TABLE IF NOT EXISTS reports (
  id          CHAR(36) NOT NULL PRIMARY KEY,
  reporter_id CHAR(36) NOT NULL,
  listing_id  CHAR(36) NOT NULL,
  reason      VARCHAR(30) NOT NULL,
  detail      VARCHAR(500) NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_reports_listing (listing_id),
  CONSTRAINT fk_reports_reporter FOREIGN KEY (reporter_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_reports_listing  FOREIGN KEY (listing_id)  REFERENCES listings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
