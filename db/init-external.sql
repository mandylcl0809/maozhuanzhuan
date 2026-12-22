-- ============================================================
-- 在 NAS 已安裝的 MySQL / MariaDB 上建立資料庫與帳號
-- ------------------------------------------------------------
-- 用法（在 NAS 上 SSH執行）：
--   mysql -u root < db/init-external.sql
--   mysql -u root maozhuanzhuan < db/schema.sql
--
-- Synology MariaDB 套件：root 預設無密碼、只可本機 socket 登入，
-- 所以上面直接用 `mysql -u root` 即可（若提示權限不足改 `sudo mysql -u root`）。
--
-- ⚠️ 執行前先把下面的 '請換成強密碼' 換成你自己的密碼，
--    並與 .env 裡的 DB_PASSWORD 保持一致。
-- ============================================================

CREATE DATABASE IF NOT EXISTS `maozhuanzhuan`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- host 網路下容器用 127.0.0.1 連過來，兩個 host 都建，避免帳號匹配問題
CREATE USER IF NOT EXISTS 'maozhuanzhuan'@'localhost' IDENTIFIED BY '請換成強密碼';
CREATE USER IF NOT EXISTS 'maozhuanzhuan'@'127.0.0.1' IDENTIFIED BY '請換成強密碼';

GRANT ALL PRIVILEGES ON `maozhuanzhuan`.* TO 'maozhuanzhuan'@'localhost';
GRANT ALL PRIVILEGES ON `maozhuanzhuan`.* TO 'maozhuanzhuan'@'127.0.0.1';
FLUSH PRIVILEGES;
