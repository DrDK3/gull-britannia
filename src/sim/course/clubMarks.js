import rdyc from '../../../data/marks/rdyc-2026.json' with { type: 'json' };
import { DART_PROJECTION } from '../geo/projection';
export const CLUB_MARKS_SOURCE = rdyc.source;
export const CLUB_MARKS = rdyc.marks;
/**
 * The features' marks with the club's marks added (in local metres), those outside `inDomain` left out.
 * A mark already in the features within 30 m of a club mark of the same name (Castle Ledge) keeps its place
 * and gains the club's id and description. The club marks no longer appear among the marks not placed.
 */
export function withClubMarks(f, inDomain = () => true) {
    const marks = f.marks.map((m) => ({ ...m }));
    for (const cm of CLUB_MARKS) {
        const p = DART_PROJECTION.toLocal(cm.lat, cm.lon);
        if (!inDomain(p.n, p.e))
            continue;
        const same = marks.find((m) => m.name === cm.name && Math.hypot(m.n - p.n, m.e - p.e) < 30);
        const src = `RDYC Sailing Programme 2026, Course Appendix §7 (approximate position ${cm.position})`;
        if (same) {
            Object.assign(same, { id: cm.id, shape: cm.shape, colour: cm.colour, source: `${same.source}; ${src}` });
            continue;
        }
        marks.push({ name: cm.name, kind: cm.kind, light: cm.light, e: p.e, n: p.n, tag: 'S', source: src, id: cm.id, shape: cm.shape, colour: cm.colour });
    }
    const placed = new Set(marks.map((m) => m.name));
    const marksNotPlaced = f.marksNotPlaced.filter((m) => !placed.has(m.name) && !/RDYC racing marks/i.test(m.name));
    return { ...f, marks, marksNotPlaced };
}
/** A club mark's position in local metres, by its course id. */
export function clubMarkLocal(id) {
    const cm = CLUB_MARKS.find((m) => m.id === id);
    return cm ? DART_PROJECTION.toLocal(cm.lat, cm.lon) : undefined;
}
