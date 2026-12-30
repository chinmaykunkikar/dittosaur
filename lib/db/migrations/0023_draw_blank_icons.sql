UPDATE `assets` SET `mtime` = 0 WHERE `id` IN (SELECT `asset_id` FROM `pictures` WHERE length(`shapes`) = 0);
