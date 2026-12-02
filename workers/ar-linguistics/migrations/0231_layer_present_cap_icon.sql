-- How many items a layer's graphic shows and the icon each item wears, as data (owner, 2026-12-02: "data built on the
-- worker — add columns in the DB so everything renders automatically, data driven"). NULL = the shape's default.
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_max INTEGER;
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_item_icon TEXT;
UPDATE ar_ling_reg_sub_layer SET present_max = CASE present_shape
    WHEN 'timeline' THEN 5 WHEN 'steps' THEN 7 WHEN 'chevrons' THEN 2 WHEN 'petals' THEN 4 WHEN 'hub' THEN 8
    WHEN 'badges' THEN 4 WHEN 'table' THEN 8 WHEN 'quotes' THEN 3 ELSE NULL END,
  present_item_icon = CASE present_shape
    WHEN 'timeline' THEN 'book.closed' WHEN 'steps' THEN 'arrow.up.right' WHEN 'petals' THEN 'circle.hexagongrid'
    WHEN 'hub' THEN 'tag.fill' WHEN 'badges' THEN 'tag.fill' ELSE NULL END
  WHERE present_part IS NOT NULL;
