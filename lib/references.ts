import type {
  AreaRef,
  PersonRef,
  ProjectRef,
  ReferenceData,
  ReferenceGroupId,
  ReferencesConfig,
  SectionRef,
  Task,
} from "./types";

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function list(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function sorted<T extends { order: number; name?: string; title?: string }>(
  items: T[],
): T[] {
  return items.sort(
    (a, b) =>
      a.order - b.order ||
      String(a.title ?? a.name ?? "").localeCompare(String(b.title ?? b.name ?? "")),
  );
}

/**
 * tasks.json is sometimes a plain object, sometimes an array of objects
 * (`[{ tasks: [...] }]`). Collect every object that could hold a collection.
 */
function rootsOf(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw.filter(isPlainObject);
  return isPlainObject(raw) ? [raw] : [];
}

/** All items named `key` across every root, de-duplicated by `id`. */
function gather(
  roots: Record<string, unknown>[],
  key: string,
): Record<string, unknown>[] {
  const seen = new Set<string>();
  const out: Record<string, unknown>[] = [];
  for (const root of roots) {
    for (const item of list(root[key])) {
      if (!isPlainObject(item)) continue;
      const id = str(item.id) ?? str(item.token) ?? str(item.title) ?? str(item.name) ?? "";
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      out.push(item);
    }
  }
  return out;
}

/**
 * Reads `areas`, `people`, `projects`, `sections` and the context taxonomy out
 * of data/tasks.json. Anything missing simply yields an empty list, so the tab
 * still renders on an older file.
 */
export function extractReferences(raw: unknown): ReferenceData {
  const roots = rootsOf(raw);

  const areas: AreaRef[] = gather(roots, "areas")
    .map((a) => ({
      id: str(a.id) ?? "",
      name: str(a.name) ?? "",
      color: str(a.color),
      order: num(a.order),
    }))
    .filter((a) => a.id && a.name);

  const people: PersonRef[] = gather(roots, "people")
    .map((p) => ({
      id: str(p.id) ?? "",
      name: str(p.name) ?? "",
      order: num(p.order),
    }))
    .filter((p) => p.id && p.name);

  const projects: ProjectRef[] = gather(roots, "projects")
    .map((p) => ({
      id: str(p.id) ?? "",
      title: str(p.title) ?? str(p.name) ?? "",
      areaId: str(p.areaId),
      areaTitle: str(p.areaTitle),
      color: str(p.color),
      status: str(p.status),
      order: num(p.order),
    }))
    .filter((p) => p.id && p.title);

  const sections: SectionRef[] = gather(roots, "sections")
    .map((s) => ({
      id: str(s.id) ?? "",
      title: str(s.title) ?? str(s.name) ?? "",
      projectId: str(s.projectId),
      order: num(s.order),
    }))
    .filter((s) => s.id && s.title);

  // Contexts declared in the taxonomy…
  const tokens: string[] = [];
  for (const root of roots) {
    const settings = isPlainObject(root.settings) ? root.settings : {};
    const taxonomy = isPlainObject(settings.taxonomy) ? settings.taxonomy : {};
    for (const c of list(taxonomy.contexts)) {
      if (!isPlainObject(c)) continue;
      const token = str(c.token);
      if (token) tokens.push(token);
    }
  }

  return {
    areas: sorted(areas),
    people: sorted(people),
    projects: sorted(projects),
    sections: sorted(sections),
    contexts: [...new Set(tokens)].sort((a, b) => a.localeCompare(b)),
  };
}

/**
 * Context list = taxonomy ∪ contexts actually used by tasks, so a token that
 * exists only on tasks is still filterable.
 */
export function mergeContexts(
  taxonomy: string[],
  used: Iterable<string>,
): string[] {
  const set = new Set(taxonomy);
  for (const t of used) if (t) set.add(t);
  return [...set].sort((a, b) => a.localeCompare(b));
}

/* ------------------------------------------------------------------ */
/* Filter menu lists                                                   */
/* ------------------------------------------------------------------ */

/** Label used when tasks.json carries no name for an id. */
function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

/**
 * Projects offered by the filter menu: the declared `projects` array first,
 * then — when tasks.json has none — every `projectId` a task actually carries,
 * labelled with a shortened id so the filter stays usable. Most frequent first.
 */
export function filterableProjects(declared: ProjectRef[], tasks: Task[]): ProjectRef[] {
  const known = new Set(declared.map((p) => p.id));
  const counts = new Map<string, number>();
  for (const task of tasks) {
    const id = task.projectId;
    if (!id || known.has(id)) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  if (!counts.size) return declared;
  const extra = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id], index): ProjectRef => ({
      id,
      title: shortId(id),
      areaId: null,
      areaTitle: null,
      color: null,
      status: null,
      order: declared.length + index,
    }));
  return [...declared, ...extra];
}

/** Same rule as {@link filterableProjects}, for sections. */
export function filterableSections(declared: SectionRef[], tasks: Task[]): SectionRef[] {
  const known = new Set(declared.map((s) => s.id));
  const counts = new Map<string, number>();
  for (const task of tasks) {
    const id = task.sectionId;
    if (!id || known.has(id)) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  if (!counts.size) return declared;
  const extra = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id], index): SectionRef => ({
      id,
      title: shortId(id),
      projectId: null,
      order: declared.length + index,
    }));
  return [...declared, ...extra];
}

/* ------------------------------------------------------------------ */
/* Visibility rules from data/config.ts (`references` block)            */
/* ------------------------------------------------------------------ */

/** `groups.<id>.hidden: true` removes the whole group. */
export function isGroupVisible(
  id: ReferenceGroupId,
  cfg: ReferencesConfig,
): boolean {
  return cfg.groups[id]?.hidden !== true;
}

/**
 * Entries of one group, honouring the two config rules:
 *  - `groups.<id>.hidden` → the group is gone;
 *  - `hideEmpty` → entries with zero tasks are dropped (an empty group then
 *    simply renders nothing, which the caller turns into "hide the group").
 */
export function visibleEntries<T>(
  id: ReferenceGroupId,
  items: T[],
  cfg: ReferencesConfig,
  count: (item: T) => number,
): T[] {
  if (!isGroupVisible(id, cfg)) return [];
  if (!cfg.hideEmpty) return items;
  return items.filter((item) => count(item) > 0);
}
