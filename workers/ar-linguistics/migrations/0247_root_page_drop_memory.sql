-- The memory hooks are not drawn on the root page (owner, 2026-12-02: "nothing here for the user", twice). The rows stay
-- in ar_ling_learn_memlet for drills; only the root page stops presenting the layer.
UPDATE ar_ling_reg_sub_layer SET present_part = NULL WHERE sub_code = '72-MEM';
