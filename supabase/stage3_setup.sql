-- =============================================================
-- CS348 Stage 3 – Indexes + Transaction RPC
-- Run this entire file in the Supabase SQL Editor once.
-- =============================================================


-- -------------------------------------------------------------
-- INDEXES
-- Each index is justified by a specific query / report below.
-- -------------------------------------------------------------

-- 1. coasters.name
--    Used by: every screen that loads the coaster list ordered by name
--      SELECT … FROM coasters ORDER BY name          (index.tsx – fetchCoasters)
--      SELECT … FROM coasters … ORDER BY name        (explore.tsx – runReport)
CREATE INDEX IF NOT EXISTS idx_coasters_name
  ON coasters (name);

-- 2. coasters.park_id  (also the FK column)
--    Used by: report filter in explore.tsx
--      SELECT … FROM coasters WHERE park_id = ?      (explore.tsx – runReport, park filter)
--    Also used by the JOIN when loading parks:park_id(name) in both tabs.
CREATE INDEX IF NOT EXISTS idx_coasters_park_id
  ON coasters (park_id);

-- 3. coasters.type
--    Used by: report type-filter in explore.tsx
--      SELECT … FROM coasters WHERE type = ?         (explore.tsx – runReport, type filter)
CREATE INDEX IF NOT EXISTS idx_coasters_type
  ON coasters (type);

-- 4. coasters.status
--    Used by: report status-filter in explore.tsx
--      SELECT … FROM coasters WHERE status = ?       (explore.tsx – runReport, status filter)
CREATE INDEX IF NOT EXISTS idx_coasters_status
  ON coasters (status);

-- 5. parks.name
--    Used by: both drop-down loaders that populate the Park selector
--      SELECT id, name FROM parks ORDER BY name      (explore.tsx + manage.tsx – loadDropdowns)
CREATE INDEX IF NOT EXISTS idx_parks_name
  ON parks (name);

-- 6. manufacturers.name
--    Used by: the manufacturer checkbox list (populated from DB – Stage 2 point c)
--      SELECT id, name FROM manufacturers ORDER BY name  (manage.tsx – loadDropdowns)
CREATE INDEX IF NOT EXISTS idx_manufacturers_name
  ON manufacturers (name);

-- 7. coastermanufacturers.coaster_id
--    Used by: loading a coaster's linked manufacturers for the edit form
--      SELECT … FROM coastermanufacturers WHERE coaster_id = ?  (manage.tsx – loadCoaster)
--    Also used by the transaction function below (DELETE step).
CREATE INDEX IF NOT EXISTS idx_coastermfg_coaster_id
  ON coastermanufacturers (coaster_id);


-- -------------------------------------------------------------
-- TRANSACTION RPC  –  save_coaster
--
-- Wraps the three-step upsert in a single PostgreSQL transaction
-- so the coaster row and its manufacturer links are always in
-- sync.  The function runs at READ COMMITTED isolation (the
-- PostgreSQL default), which is appropriate for this workload.
-- If concurrent writers needed to be handled, REPEATABLE READ
-- or SERIALIZABLE could be used by adding:
--   SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
-- as the first statement inside the BEGIN block.
--
-- Isolation justification:
--   READ COMMITTED prevents dirty reads while allowing other
--   sessions to proceed concurrently.  Lost-update risk is
--   negligible here because the mobile app is designed for a
--   single authenticated user at a time; the RPC replaces all
--   manufacturer links atomically, so partial writes cannot occur.
-- -------------------------------------------------------------

CREATE OR REPLACE FUNCTION save_coaster(
  p_id            INTEGER,      -- NULL  → INSERT,  non-NULL → UPDATE
  p_name          TEXT,
  p_park_id       INTEGER,
  p_type          TEXT,
  p_height_ft     NUMERIC,
  p_speed_mph     NUMERIC,
  p_duration_sec  INTEGER,
  p_year_opened   INTEGER,
  p_status        TEXT,
  p_manufacturer_ids INTEGER[]  -- may be empty array or NULL
)
RETURNS INTEGER                  -- returns the coaster id
LANGUAGE plpgsql
AS $$
DECLARE
  v_coaster_id INTEGER;
BEGIN
  IF p_id IS NULL THEN
    -- Step 1a: INSERT new coaster
    INSERT INTO coasters (name, park_id, type, height_ft, speed_mph, duration_sec, year_opened, status)
    VALUES (p_name, p_park_id, p_type, p_height_ft, p_speed_mph, p_duration_sec, p_year_opened, p_status)
    RETURNING id INTO v_coaster_id;
  ELSE
    -- Step 1b: UPDATE existing coaster
    UPDATE coasters
    SET
      name         = p_name,
      park_id      = p_park_id,
      type         = p_type,
      height_ft    = p_height_ft,
      speed_mph    = p_speed_mph,
      duration_sec = p_duration_sec,
      year_opened  = p_year_opened,
      status       = p_status
    WHERE id = p_id;
    v_coaster_id := p_id;
  END IF;

  -- Step 2: Remove all existing manufacturer links for this coaster
  DELETE FROM coastermanufacturers
  WHERE coaster_id = v_coaster_id;

  -- Step 3: Re-insert the selected manufacturer links
  IF cardinality(p_manufacturer_ids) > 0 THEN
    INSERT INTO coastermanufacturers (coaster_id, manufacturer_id)
    SELECT v_coaster_id, unnest(p_manufacturer_ids);
  END IF;

  -- All three steps either commit together or roll back together.
  RETURN v_coaster_id;
END;
$$;
