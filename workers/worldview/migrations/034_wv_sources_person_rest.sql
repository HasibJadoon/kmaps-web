-- 034: the last works naming a maker on file, tied to that person (shelved under them, found by their name).
UPDATE wv_sources SET person_ref = CASE id
  WHEN 'src-lbr-declaration-of-breda' THEN 'PN:charles-ii'
  WHEN 'src-orx-art-ingres-odalisque' THEN 'PN:ingres'
  WHEN 'src-orx-art-delacroix-sardanapalus' THEN 'PN:eugene-delacroix'
  WHEN 'src-orx-art-delacroix-algiers' THEN 'PN:eugene-delacroix'
  WHEN 'src-orx-art-gerome-slave-market' THEN 'PN:jean-leon-gerome'
  WHEN 'src-orx-art-gerome-snake-charmer' THEN 'PN:jean-leon-gerome'
  WHEN 'src-lbr-gulhane-1839' THEN 'PN:abdulmecid-i'
  WHEN 'src-nietzsche-gay-science' THEN 'PN:friedrich-nietzsche'
  WHEN 'src-harari-homo-deus' THEN 'PN:yuval-noah-harari'
  WHEN 'src-kingsnorth-against-the-machine' THEN 'PN:paul-kingsnorth'
  WHEN 'src-xenophanes-fragments' THEN 'PN:xenophanes'
  END, updated_at = datetime('now')
 WHERE person_ref IS NULL AND id IN ('src-lbr-declaration-of-breda','src-orx-art-ingres-odalisque','src-orx-art-delacroix-sardanapalus',
   'src-orx-art-delacroix-algiers','src-orx-art-gerome-slave-market','src-orx-art-gerome-snake-charmer','src-lbr-gulhane-1839',
   'src-nietzsche-gay-science','src-harari-homo-deus','src-kingsnorth-against-the-machine','src-xenophanes-fragments');
