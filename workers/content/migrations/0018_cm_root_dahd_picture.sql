-- 0018: the root page of دحض gets its picture: one watercolour scene (Z-Image Turbo, made locally). The doc holds the
-- picture alone (meta.images, no blocks), so the page stays composed from the root's data. Owner = the سمو doc's owner.
INSERT OR IGNORE INTO cm_documents (doc_id, core_user_ref, doc_type, title, title_ar, slug, language, publication_state, tags_json, meta_json, domain, subdomain)
SELECT 'CM:DOC:qr:root:dhd', core_user_ref, 'root_presentation', 'دحض — losing its footing', 'دحض', 'qr-root-dhd', 'en', 'published', '["root", "dhd"]',
       '{"root_uids": ["8e655777a8015522e464889736"], "root": "دحض", "parts": null, "images": [{"alt": "دَحْض — the foot, the camel, the sun and the argument all lose their footing", "url": "/api/ar/audio/roots/dahd/img/dahd_01_scene.jpg"}]}',
       'quran', 'root'
  FROM cm_documents WHERE doc_id = 'CM:DOC:qr:root:smw';
