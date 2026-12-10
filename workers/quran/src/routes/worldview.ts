import type { Router } from '../../../shared/src/router';
import { badRequest, ok } from '../../../shared/src/response';
import { parseIntParam } from '../../../shared/src/validate';
import type { QuranEnv } from '../env';
import { ProjectionRepo, type DocLink } from '../repositories/projection.repo';

function parseSurahId(id: string): number | null {
  const surahId = parseIntParam(id);
  return surahId && surahId >= 1 && surahId <= 114 ? surahId : null;
}

/** The sūra's worldview hub: the tiles that hold something, each with its count. A tile the worker cannot measure yet
 *  (nodes, sources, podcasts, links) is left out rather than shown empty; notes live on the doc space, not here. */
function hub(surahId: number, documents: number) {
  const tiles = [
    { id: 'documents', title: 'Linked documents', icon: 'doc.text', tagline: 'Worldview documents that cite this sūra', count: documents },
  ].filter((t) => t.count > 0);
  return {
    ok: true,
    surahId,
    tiles,
    counts: {
      nodes: null as number | null,
      sources: null as number | null,
      notes: null as number | null,
      documents,
    },
  };
}

function mapDocLink(row: DocLink) {
  return {
    id: row.id,
    title: row.cm_doc_ref,
    doc_type: row.link_type,
    summary: row.note_md ?? undefined,
    status: 'active',
    block_count: 0,
    node_count: 0,
  };
}

export function worldviewRoutes(router: Router<QuranEnv>) {
  router.get('/qr/surahs/:id/worldview', async (request, env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');

    const repo = new ProjectionRepo(env.DB_QR);

    const documents = await repo.docLinksForSurah(surahId);
    return ok(hub(surahId, documents.length));
  });

  router.get('/qr/surahs/:id/worldview/nodes', async (request, env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');

    return ok({ ok: true, surahId, total: null, nodes: [], unmeasured: true });
  });

  router.get('/qr/surahs/:id/worldview/documents', async (_request, env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');

    const documents = await new ProjectionRepo(env.DB_QR).docLinksForSurah(surahId);

    return ok({
      ok: true,
      surahId,
      total: documents.length,
      documents: documents.map(mapDocLink),
    });
  });

  router.get('/qr/surahs/:id/worldview/sources', async (_request, _env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');
    return ok({ ok: true, surahId, total: null, sources: [], unmeasured: true });
  });

  router.get('/qr/surahs/:id/worldview/notes', async (_request, _env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');
    return ok({ ok: true, surahId, total: null, notes: [], unmeasured: true });
  });

  router.get('/qr/surahs/:id/worldview/podcasts', async (_request, _env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');
    return ok({ ok: true, surahId, total: 0, items: [], podcasts: [] });
  });

  router.get('/qr/surahs/:id/worldview/links', async (_request, _env, { id }) => {
    const surahId = parseSurahId(id);
    if (!surahId) return badRequest('Invalid surah ID');
    return ok({ ok: true, surahId, total: 0, links: [] });
  });
}
