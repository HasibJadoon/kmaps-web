import type { Router } from '../../../shared/src/router';
import { ok } from '../../../shared/src/response';
import { callService } from '../../../shared/src/service-client';
import type { QuranEnv } from '../env';
import { labels } from '../lib/labels';

// Mastery · now (owner 2026-12-10): the roots being mastered right now, picked by hand — "Root دحض, just 1 → its linked
// roots → synthesis → km_content root story slides". The picks are qr_study_label rows (scope 'mastery_root', key = the
// root as AL writes it, sort = order); nothing is filled from practice. Each root comes with what AL knows of it
// (/al/root/links/:root) and its km_content presentation (/cm/roots/:uid/presentation). The old practised items are
// core's /core/srs/mastery, drawn under a line.

interface Links {
  root: string; uid: string | null;
  asl: unknown[]; linked: { root: string; kinds: string[]; gloss: string | null }[];
  synthesis: { headline: string | null; headlineAr: string | null; core: string | null; picture: string | null; arc: string[]; layers: number };
}
interface Presentation {
  nodes: unknown[]; essay: { slug: string; title: string } | null;
  deck: { slug: string; title: string; slides: number } | null; images: unknown[];
}

export function masteryRoutes(router: Router<QuranEnv>) {
  router.get('/qr/mastery/now', async (_req, env) => {
    const L = await labels(env);
    const head = L.mastery_head?.[0];
    const picks = L.mastery_root ?? [];
    const roots = await Promise.all(picks.map(async (p) => {
      const root = p.key;
      const links = env.AR_LINGUISTICS
        ? await env.AR_LINGUISTICS.fetch(`https://al/al/root/links/${encodeURIComponent(root)}`)
            .then(async (r) => (r.ok ? ((await r.json()) as { data: Links }).data : null)).catch(() => null)
        : null;
      const uid = links?.uid ?? (p.extra?.uid as string | undefined) ?? null;
      const pres = uid
        ? await callService<{ data?: Presentation }>(env.CONTENT, `/cm/roots/${encodeURIComponent(uid)}/presentation`)
            .then((r) => r.data ?? null).catch(() => null)
        : null;
      // where the root stands in the Qurʾān: each sūra with its āyāt and the word as written there
      const occ = await env.DB_QR.prepare(
        `SELECT o.surah AS surah, o.ayah AS ayah, o.word_text AS word, s.name_translit AS name, s.name_ar AS nameAr
           FROM qr_word_occurrence o LEFT JOIN qr_surah s ON s.id = o.surah
          WHERE o.root = ? ORDER BY o.surah, o.ayah, o.word_index`).bind(root)
        .all<{ surah: number; ayah: number; word: string; name: string | null; nameAr: string | null }>()
        .then((r) => r.results ?? []).catch(() => []);
      const bySurah = new Map<number, { surah: number; name: string | null; nameAr: string | null; ayat: { ayah: number; word: string }[] }>();
      for (const o of occ) {
        const g = bySurah.get(o.surah) ?? { surah: o.surah, name: o.name, nameAr: o.nameAr, ayat: [] };
        g.ayat.push({ ayah: o.ayah, word: o.word });
        bySurah.set(o.surah, g);
      }
      return {
        root, uid, note: p.detail ?? null, color: p.color ?? null,
        surahs: [...bySurah.values()],
        asl: links?.asl ?? [],
        linked: links?.linked ?? [],
        synthesis: links?.synthesis ?? { headline: null, headlineAr: null, core: null, picture: null, arc: [], layers: 0 },
        story: {
          nodes: pres?.nodes?.length ?? 0,
          deck: pres?.deck ?? null,
          essay: pres?.essay ?? null,
          images: pres?.images?.length ?? 0,
        },
        // the root's own page in the one reader: its synthesis, and its story nodes where they are built
        page: `reader/root/${root}`,
      };
    }));
    return ok({
      title: head?.label ?? 'Now mastering', titleAr: head?.labelAr ?? 'أُتْقِنُ الآن', tagline: head?.detail ?? '',
      olderTitle: head?.extra?.olderTitle ?? 'Practised before', olderTitleAr: head?.extra?.olderTitleAr ?? 'مِمَّا سَبَقَ',
      // the skills the Master cards already hold — the Drill page under Master leaves them out (no concept twice)
      covers: Array.isArray(head?.extra?.covers) ? (head!.extra!.covers as string[]) : [],
      roots,
    });
  });
}
