/**
 * Facts about what CodeAtlas does today, checked against the backend.
 * Marketing copy reads from here so it can't drift from the product.
 */

/**
 * backend/parser/engine.py, _get_language_from_ext (SQL is read for the data
 * layer only). The parser reads these files line by line with patterns, not
 * a full syntax tree, so copy says "read", not "parsed". Route detection
 * covers JS/TS, Python, Go, Java and C#; PHP and Ruby get functions only.
 */
export const supportedLanguages = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Go',
  'Java',
  'C#',
  'PHP',
  'Ruby',
];

/**
 * The categories the AI step is asked to check, from the prompt in
 * backend/reasoning_engine/logic_gap_detection.py. (models/core.py accepts
 * 11, but only these 7 are requested.)
 */
export const flawCategories = [
  'Security',
  'Authorization',
  'Validation',
  'Data',
  'API',
  'Error handling',
  'Architecture',
];
export const flawCategoryCount = flawCategories.length;

/** Longest evidence snippet a report keeps (evidenceTraces[].snippet_or_description). */
export const maxSnippetChars = 200;

/** "JavaScript, TypeScript, … and Ruby". */
export const languageList = `${supportedLanguages.slice(0, -1).join(', ')} and ${supportedLanguages.at(-1)}`;

/** backend/repositories/routes.py ALLOWED_GIT_HOSTS: public HTTPS repos, shallow-cloned (depth 1). */
export const gitHosts = ['github.com', 'gitlab.com', 'bitbucket.org'];

/** backend/repositories/storage_adapter.py defaults (configurable per deployment). */
export const zipLimits = {
  compressedMb: 50,
  uncompressedMb: 250,
  files: 10_000,
};

/** backend/auth/dependencies.py. Viewers can't start scans (WRITE_ROLES). */
export const roles = [
  {
    name: 'Admin',
    can: 'Everything, across every organization, plus the admin console.',
  },
  {
    name: 'Organization Owner',
    can: 'Scan, re-scan and delete projects in their organization.',
  },
  {
    name: 'Developer',
    can: 'Scan, re-scan and read reports in their organization.',
  },
  {
    name: 'Viewer',
    can: 'Read reports in their organization. Can’t start scans.',
  },
] as const;
