-- 019_wv_ui_words.sql — every word a Worldview screen draws, and its few settings, as data.
--
-- The iOS app holds no English of its own for Worldview (owner, 2026-12-04: "all views based on data instead of hard
-- coding all labels"). One row per screen in wv_renderer_presets (renderer_type 'screen', slug 'ui.<screen>'):
--   config_json = { "labels": { "<key>": "<words, {n}-style slots>" }, "config": { "<key>": <setting> } }
-- Served flat by GET /wv/ui (routes/ui.ts) as [{ key: "<screen>.<key>", text }], cached in its own family ('ui').
-- A key ending in _one is the singular of a count phrase. Change words by updating config_json — no app release.
-- kmaps-ios scripts/check_wv_ui_keys.py checks every key the screens use is here.

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:arc_hub', 'ui.arc_hub', 'arc_hub', 'screen',
   '{"labels": {"load_failed": "Couldn’t load the arc.", "sign_in": "Sign in to follow an arc."}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:arc_listen', 'ui.arc_listen', 'arc_listen', 'screen',
   '{"labels": {"untitled": "Worldview"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:arc_map', 'ui.arc_map', 'arc_map', 'screen',
   '{"labels": {"footer_title": "THE PASSAGE", "stations": "{n} stations", "stations_one": "1 station", "untitled": "Untitled"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:arc_phase', 'ui.arc_phase', 'arc_phase', 'screen',
   '{"labels": {"audiobook_line": "{n} tracks · {time} · read by volunteers, public domain", "continue_reading": "CONTINUE READING", "gloss": "The question", "hours": "{h} h", "lenses": "Lenses", "librivox": "LibriVox", "listen_title": "LISTEN · LIBRIVOX", "major_concepts": "MAJOR CONCEPTS", "minutes": "{m} min", "note": "Note", "parallel": "Arabic parallel", "parts": "{n} parts", "parts_one": "1 part", "readings": "Readings", "references": "References", "shared_concepts": "Shared concepts", "shared_count": "{works} works · {links} passages", "texts_failed": "Couldn’t load the texts.", "write": "Write a note"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:arc_reader', 'ui.arc_reader', 'arc_reader', 'screen',
   '{"labels": {"agrees_on": "Agrees on", "backlinks": "Linked passages", "both": "Both", "cancel": "Cancel", "change": "Change", "copy_cited": "Copy passage with citation", "copy_text": "Copy passage text", "differs_on": "Differs on", "english": "English", "every_passage": "EVERY PASSAGE", "greek": "Greek", "link": "Link concept", "link_confirm": "Link", "link_failed": "Couldn’t link — are you signed in?", "listen_book": "Listen to the book", "listen_in_ar": "Listen in Arabic", "listen_in_en": "Listen in English", "minutes": "{n} min", "next": "NEXT", "next_chapter": "NEXT CHAPTER", "note": "Note", "note_save": "Save", "passages": "{n} passages", "pause": "Pause", "positions": "{n} positions", "positions_one": "1 position", "previous": "PREVIOUS", "propose": "Propose “{q}”", "propose_failed": "Couldn’t propose — are you signed in?", "proposed": "Proposed", "quote": "Words in the passage", "remove_link": "Remove link", "resume": "Resume", "search": "Search concepts", "tally_against": "{n} against", "tally_for": "{n} for", "text_failed": "Couldn’t load the text.", "voice_ar": "العربية", "voice_en": "English", "why": "Why", "write": "Write a note"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:arcs', 'ui.arcs', 'arcs', 'screen',
   '{"labels": {"band_subtitle": "Guided reading routes — each stop in reading order", "band_title": "ARCS", "continues_in": "continues in {title}", "crumb_worldview": "Worldview", "empty": "No arc has been laid out yet.", "language_fallback": "arc", "load_failed": "Couldn’t load arcs", "sign_in": "Sign in to follow an arc.", "title": "Arcs"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas', 'ui.atlas', 'atlas', 'screen',
   '{"labels": {"books": "{n} books", "books_caps": "{n} BOOKS", "books_caps_one": "1 BOOK", "books_one": "1 book", "born": "b. {year}", "died": "d. {year}", "field_terms_line": "The key terms of this field", "fields": "{n} fields", "fields_one": "1 field", "figures_works": "{figures} figures · {works} works", "global_terms": "Global Terms", "global_terms_caps": "GLOBAL TERMS", "global_terms_field": "GLOBAL TERMS · {field}", "global_terms_line": "One list of key terms across every field", "items": "{n} items", "items_one": "1 item", "kind_article": "ARTICLE", "kind_book": "BOOK", "kind_diwan": "DĪWĀN", "kind_podcast": "PODCAST", "kind_video": "LECTURE", "live": "{n} live", "no_fields": "No fields yet.", "on_the_timeline": "{n} on the timeline", "parts": "{n} parts", "parts_caps": "{n} PARTS", "parts_caps_one": "1 PART", "parts_one": "1 part", "planned": "{n} planned", "planned_caps": "PLANNED", "read_as_arc": "READ AS AN ARC", "search_people": "Search people", "tagline": "Faiths, civilisations, ages and ideas — read from their sources", "terms": "{n} terms", "terms_caps": "{n} TERMS", "terms_caps_one": "1 TERM", "terms_one": "1 term", "thinkers": "Thinkers", "thinkers_caps": "THINKERS", "thinkers_line": "{n} people on file — oldest first", "title": "Worldview", "title_ar": "رؤية العالم"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas_centuries', 'ui.atlas_centuries', 'atlas_centuries', 'screen',
   '{"labels": {"ad": "Anno Domini", "bc": "Before Christ", "card_line": "Abraham to now — everything in its century", "card_title": "CENTURY BY CENTURY", "centuries": "{n} centuries", "centuries_one": "1 century", "entries": "{n} entries", "entries_one": "1 entry", "tagline": "Everything in the Atlas, placed in the century it begins in", "title": "Century by century", "title_ar": "قرنًا بعد قرن"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas_detail', 'ui.atlas_detail', 'atlas_detail', 'screen',
   '{"labels": {"key_figures": "KEY FIGURES", "key_ideas": "KEY IDEAS", "key_works": "KEY WORKS", "less": "Less", "note_arc_reading": "An overview from reference works. The arc above is being read from its sources.", "note_overview": "An overview from reference works. The arc itself is planned, and will be read from its sources.", "note_planned": "This arc is planned — its place in the atlas is kept, and it will be read from its sources.", "phase_of": "{arc} · phase {n} of {total}", "read_as_arc": "READ AS AN ARC", "read_in_arc": "READ IN AN ARC", "read_more": "Read more", "sources": "SOURCES", "title_overview": "Overview", "title_planned": "Planned"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas_isms', 'ui.atlas_isms', 'atlas_isms', 'screen',
   '{"labels": {"arc": "ARC", "figures_works": "{figures} figures · {works} works", "on_its_timeline": "{n} on its timeline", "overview": "OVERVIEW", "planned": "PLANNED", "shelf": "SHELF"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas_library', 'ui.atlas_library', 'atlas_library', 'screen',
   '{"labels": {"all_their_works": "All their works", "in_the_library": "IN THE LIBRARY", "minutes": "{n} min", "none_yet": "none yet"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas_search', 'ui.atlas_search', 'atlas_search', 'screen',
   '{"labels": {"items": "ITEMS", "no_match": "Nothing in the Atlas matches “{query}”.", "prompt": "Search the Atlas", "rooms": "ROOMS", "shelves": "SHELVES"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:atlas_timeline', 'ui.atlas_timeline', 'atlas_timeline', 'screen',
   '{"labels": {"books": "{n} BOOKS", "books_one": "1 BOOK", "century": "{n}{suffix} century", "century_bc": "{n}{suffix} century BC", "figures": "{n} figures", "figures_one": "1 figure", "live": "{n} live", "live_arc": "LIVE ARC", "on_the_timeline": "{n} on the timeline", "overview": "OVERVIEW", "planned": "PLANNED", "suffix_nd": "nd", "suffix_rd": "rd", "suffix_st": "st", "suffix_th": "th", "terms": "{n} TERMS", "terms_one": "1 TERM", "works": "{n} works", "works_one": "1 work"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:author', 'ui.author', 'author', 'screen',
   '{"labels": {"dated": "{n} dated", "lifeline": "A life in works", "pages": "{n} pages", "pages_one": "1 page", "poems": "{n} poems", "poems_one": "1 poem", "sections": "{n} sections", "sections_one": "1 section", "works": "Works", "works_count": "{n} in the corpus"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:fields', 'ui.fields', 'fields', 'screen',
   '{"labels": {"band_subtitle": "the subjects each claim belongs to", "band_title": "FIELDS", "branches": "{n} branches", "branches_one": "1 branch", "claims": "{n} claims", "claims_one": "1 claim", "detail_subtitle": "everything kept under this field", "kinds_subtitle": "what a worldview is — a religion, a movement, a discipline", "kinds_title": "KINDS", "library_subtitle": "the key ideas this field uses", "library_title": "LIBRARY OF TERMS", "no_worldview": "No worldview has been filed under this field yet.", "nothing_filed": "nothing filed yet", "nothing_filed_header": "NOTHING FILED YET", "nothing_written": "Nothing written here yet", "sources": "{n} sources", "sources_one": "1 source", "terms": "{n} terms", "terms_one": "1 term", "thinkers": "{n} thinkers", "thinkers_one": "1 thinker", "title": "Fields", "worldviews": "{n} worldviews", "worldviews_one": "1 worldview", "worldviews_subtitle": "the worldviews that speak in this field", "worldviews_title": "WORLDVIEWS"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:graph', 'ui.graph', 'graph', 'screen',
   '{"labels": {"connections": "CONNECTIONS {n}", "couldnt_draw": "Couldn’t draw this map", "fetch_failed": "This map could not be fetched.", "labels": "labels", "mode_float": "float", "mode_focus": "focus", "mode_groups": "groups", "more": "+ {n} more — tap a linked claim to follow it", "no_claims": "It has no claims yet.", "no_links": "No links recorded for this claim.", "reset": "reset", "short": "short", "summary": "{claims} claims · {links} links", "unlinked": "{n} unlinked"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:home_cards', 'ui.home_cards', 'home_cards', 'screen',
   '{"labels": {"arcs": "{n} arcs", "arcs_one": "1 arc"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:intake', 'ui.intake', 'intake', 'screen',
   '{"labels": {"author": "Author", "born": "Born", "cancel": "Cancel", "died": "Died", "file": "File", "from": "From", "guest": "Guest", "host": "Host", "in_arabic": "In Arabic", "journal": "Journal", "kind_article": "Article", "kind_book": "Book", "kind_of_voice": "Kind of voice", "kind_person": "Person", "kind_podcast": "Podcast", "language": "Language", "line_article": "a paper or essay — joins the Library", "line_book": "a book to read or cite — joins the Library", "line_person": "a thinker, scholar or voice — joins the Thinkers", "line_podcast": "an episode — joins the Library", "link": "Link", "linked_to": "Linked to {name}", "minutes": "Minutes", "name": "Name", "prompt_author": "Start typing a name", "prompt_born": "1889", "prompt_died": "1973", "prompt_from": "Egyptian", "prompt_guest": "Gabriel Reynolds", "prompt_host": "Preston Sprinkle", "prompt_journal": "Der Islam", "prompt_link": "https://…", "prompt_minutes": "64", "prompt_name": "Ṭāhā Ḥusayn", "prompt_name_ar": "طه حسين", "prompt_publisher": "Brill", "prompt_show": "Theology in the Raw", "prompt_title": "In Search of the Primitive Church", "prompt_title_ar": "العنوان", "prompt_what_it_is": "Why it belongs here — its argument, its place", "prompt_who_they_are": "A line or two — what they argued, why they matter", "prompt_year": "1926", "publisher": "Publisher", "room": "Room", "sheet_title": "Add to Worldview", "show": "Show", "strip_title": "ADD TO THE ATLAS", "strip_title_ar": "أضف", "title": "Title", "voice_on_file": "Voice on file (optional)", "what_it_is": "What it is", "who_they_are": "Who they are", "year": "Year"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:lens', 'ui.lens', 'lens', 'screen',
   '{"labels": {"bce": "{n} BCE", "empty_body": "No other view has been set beside this passage yet.", "empty_title": "No contrast here yet", "fetch_failed": "The contrast could not be fetched.", "readings": "{n} readings, answered", "readings_one": "1 reading, answered", "title": "Qurʾānic Lens", "undated": "undated"}, "config": {"surah": 30, "ayah_from": 2, "ayah_to": 6}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:library', 'ui.library', 'library', 'screen',
   '{"labels": {"authors": "{n} AUTHORS", "authors_one": "1 AUTHOR", "born_year": "b. {year}", "clear_search": "Clear search", "count_domains": "{n} DOMAINS · {sources} SOURCES", "count_domains_one": "1 DOMAIN · {sources} SOURCES", "count_sources": "{n} SOURCES", "count_sources_one": "1 SOURCE", "died_year": "d. {year}", "error_generic": "Something went wrong loading this.", "error_network": "Network unavailable.", "error_server": "Server error ({code}).", "error_sign_in": "Sign in to view this.", "load_failed": "Couldn’t load the library", "notes": "Notes", "notes_count": "{n} NOTES · WRITTEN HERE", "notes_count_one": "1 NOTE · WRITTEN HERE", "nothing_matches": "NOTHING MATCHES", "search": "Search the library", "sign_in": "Sign in to browse the Worldview library.", "title": "Library", "unattributed": "Unattributed", "untitled": "Untitled", "works": "{n} WORKS", "works_one": "1 WORK"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:maps', 'ui.maps', 'maps', 'screen',
   '{"labels": {"band_subtitle": "claims and the replies to them, drawn as a map", "band_title": "MAPS", "measure": "{claims} CLAIMS · {links} LINKS", "separate_note": "These maps share no claims or links — each one stands on its own.", "title": "Maps"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:poem', 'ui.poem', 'poem', 'screen',
   '{"labels": {"copy_couplet": "Copy couplet"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:practice', 'ui.practice', 'practice', 'screen',
   '{"labels": {"deck": "Worldview", "empty": "Nothing to practise here yet.", "flawless": "Flawless.", "good": "Good reading.", "keep_at": "Keep at it — each one goes to your review.", "loading": "Gathering the figures and passages…", "praise_1": "Exactly", "praise_2": "Well read", "praise_3": "That''s it", "praise_4": "Spot on", "sign_in_message": "What you practise goes to your review.", "sign_in_title": "Sign in to practise"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:rhetoric', 'ui.rhetoric', 'rhetoric', 'screen',
   '{"labels": {"aimed_at": "AIMED AT", "band_subtitle": "the figures political English argues with — and what each one hides", "band_title": "RHETORICAL TERMS", "figures_measure": "TYPES", "figures_subtitle": "metaphor, kināya, euphemism, framing — each against its balāgha counterpart", "figures_title": "The figures themselves", "nothing_filed": "Nothing here for this filter yet.", "search_prompt": "Search a phrase, or what it hides", "stance": "STANCE", "title": "Rhetoric"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:rhetoric_detail', 'ui.rhetoric_detail', 'rhetoric_detail', 'screen',
   '{"labels": {"attested_subtitle": "real uses, and what each one did", "attested_title": "WHERE IT WAS SAID", "counter_move": "COUNTER-MOVE", "figure_subtitle": "and the balāgha term it answers to", "figure_title": "THE FIGURE", "hides": "WHAT IT HIDES", "locus": "BEST-KNOWN USE", "origin": "WHERE IT COMES FROM", "picture": "THE PICTURE", "practise_measure": "STUDY", "practise_subtitle": "recognise it, reach for it, say what it hides — each drill then goes to review", "practise_title": "Practise it", "puts_forward": "IT PUTS FORWARD", "register": "{register} register", "says": "WHAT IT SAYS", "title": "Entry"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:rhetoric_devices', 'ui.rhetoric_devices', 'rhetoric_devices', 'screen',
   '{"labels": {"band_subtitle": "each English label against the balāgha term it answers to", "band_title": "THE FIGURES", "family_argument_move": "ARGUMENT MOVES", "family_figure_of_thought": "FIGURES OF THOUGHT", "family_frame": "FRAMES", "family_scheme": "SCHEMES", "family_trope": "TROPES", "fit": "FIT · {fit}", "no_counterpart": "NO CLASSICAL COUNTERPART", "note_argument_move": "not a figure but a manoeuvre", "note_figure_of_thought": "the turn is in the thought, not the wording", "note_frame": "a modern idea; balāgha treats it in pieces", "note_scheme": "an arrangement of words that argues by its shape", "note_trope": "a word turned from its own sense", "title": "Figures"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:root', 'ui.root', 'root', 'screen',
   '{"labels": {"offline": "The Atlas could not be reached, and nothing of it is kept on this phone yet.", "retry": "Try again", "title": "Worldview"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:shelves', 'ui.shelves', 'shelves', 'screen',
   '{"labels": {"big_band": "BIG QUESTIONS", "big_count": "{n} questions", "big_count_one": "1 question", "big_title": "Big questions", "books_head": "On file", "branches": "Branches", "claims_head": "Claims", "comparison_title": "Comparison", "comparisons": "COMPARISONS", "debates_band": "QUESTIONS & CLAIMS", "debates_subtitle": "{topics} topics · {claims} claims · {questions} questions, by the book they come from", "debates_title": "Questions & claims", "kind_arc": "Readings", "kind_article": "Articles", "kind_book": "Books", "kind_diwan": "Dīwāns", "kind_document": "Documents", "kind_other": "Other", "kind_podcast": "Podcasts", "kind_video": "Lectures", "n_claims": "{n} claims", "n_claims_one": "1 claim", "n_sources": "{n} sources", "n_sources_one": "1 source", "n_topics": "{n} topics", "n_topics_one": "1 topic", "other": "OTHER", "parts": "{n} parts", "parts_one": "1 part", "shown_all": "All {n} shown", "topic_counts": "{claims} claims · {questions} questions", "topics_head": "Topics", "tradition_empty": "On file, but nothing read under it yet.", "traditions_band": "TRADITIONS", "traditions_subtitle": "{filled} of {n} with readings on file: religions, schools, movements and disciplines", "traditions_title": "Traditions", "type_discipline": "Disciplines", "type_era": "Eras", "type_ideology": "Ideologies", "type_movement": "Movements", "type_mysticism": "Mysticism", "type_philosophy": "Philosophies", "type_religion": "Religions", "waiting": "Nothing read yet", "within": "within {name}"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:source', 'ui.source', 'source', 'screen',
   '{"labels": {"chapters": "{n} chapters", "chapters_one": "1 chapter", "couplets": "{n} بیت", "listen_book": "Listen to the whole book", "listen_book_count": "{n} recited poems, one after another", "load_failed": "Couldn’t load", "min_read": "{n} min read", "quick_read": "Quick read", "recitation": "recitation", "sections": "{n} sections", "sections_one": "1 section", "sign_in": "Sign in to read this source.", "start_reading": "Start reading", "toc": "TABLE OF CONTENTS", "toc_empty": "No chapters found for this source.", "type_article": "Article", "type_book": "Book", "type_document": "Document", "type_essay": "Essay", "type_lecture": "Lecture", "type_paper": "Paper", "type_podcast": "Podcast", "type_report": "Report", "type_scripture": "Scripture", "type_source": "Source", "type_video": "Video", "unit_appendix": "Appendix", "unit_chapter": "Chapter", "unit_conclusion": "Conclusion", "unit_introduction": "Introduction", "unit_part": "Part", "unit_preface": "Preface", "unit_section": "Section", "unit_unit": "Unit", "unit_verse": "Verse", "unit_volume": "Volume", "untitled": "Untitled"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:talk_reader', 'ui.talk_reader', 'talk_reader', 'screen',
   '{"labels": {"follow": "Follow the video", "key_terms": "Key terms", "kicker": "Worldview", "listen_audio": "Listen to the audio", "next_passage": "Next passage", "next_talk": "NEXT TALK", "open_youtube": "Open on YouTube", "pause": "Pause", "play": "Play", "previous_passage": "Previous passage", "previous_talk": "PREVIOUS TALK", "said_in": "SAID IN {n} PASSAGES", "said_in_one": "SAID IN 1 PASSAGE", "size_larger": "Larger", "size_larger_n": "Larger {n}", "size_smaller": "Smaller", "size_smaller_n": "Smaller {n}", "size_standard": "Standard", "stop_following": "Stop following the video", "talk_badge": "TALK {n} OF {of}", "term_failed": "Couldn’t load the term.", "text_size": "Text size", "watch_video": "Watch the video"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:terms', 'ui.terms', 'terms', 'screen',
   '{"labels": {"inside_count": "{n} terms inside", "inside_count_one": "1 term inside", "inside_subtitle": "what is filed under {term}", "inside_title": "INSIDE THIS", "none_filed": "No terms have been filed here yet."}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:timeline', 'ui.timeline', 'timeline', 'screen',
   '{"labels": {"all_events": "ALL EVENTS", "band_subtitle": "one list of dated events, sorted a different way on each card", "band_title": "TIMELINES", "bce": "{n} BCE", "century": "{ordinal} century", "chip_all": "all", "empty_body": "No dated events for this filter.", "empty_title": "Nothing here yet", "events_count": "{n} EVENTS", "events_count_one": "1 EVENT", "fetch_failed": "The timeline could not be fetched.", "filtered": "FILTERED", "gap": "{range} · {n} centuries with no record", "gap_one": "{range} · 1 century with no record", "ordinal_nd": "{n}nd", "ordinal_rd": "{n}rd", "ordinal_st": "{n}st", "ordinal_th": "{n}th", "span": "{from} to {to} century", "span_single": "{from} century", "title": "Timeline", "type_measure": "TYPE · {type}", "undated": "UNDATED", "undated_count": "{n} undated, listed last", "whole": "Everything, in order", "whole_subtitle": "everything dated, century by century"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:unit_reader', 'ui.unit_reader', 'unit_reader', 'screen',
   '{"labels": {"light_early": "light early", "light_late": "light late", "listen": "Listen with the text", "no_content": "No content yet", "note": "Note", "size_specimen": "بشنو این نی چون شکایت می‌کند", "sync": "Sync", "sync_default": "default", "sync_hint": "If the light trails the voice, move right. If it runs ahead, move left.", "sync_offset": "{sign}{n} s", "verse_size": "Verse size", "watch": "Watch recitation"}}',
   'Worldview screen words');

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:ways', 'ui.ways', 'ways', 'screen',
   '{"labels": {"arcs": "Arcs", "arcs_glyph": "⌒", "fields": "Fields", "fields_glyph": "❖", "lens": "Qurʾānic Lens", "lens_glyph": "◑", "library": "Library", "library_glyph": "▤", "maps": "Maps", "maps_glyph": "◈", "rhetoric": "Rhetoric", "rhetoric_glyph": "❝", "studies": "Research", "studies_glyph": "❡", "timeline": "Timeline", "timeline_glyph": "◷"}, "config": {"podcasts_arc": "src-islam-christianity-voices"}}',
   'Worldview screen words');
