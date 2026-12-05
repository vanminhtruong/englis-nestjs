export const VOCABULARY_LAYOUTS = ['grid', 'list', 'tree'] as const;
export type VocabularyLayout = (typeof VOCABULARY_LAYOUTS)[number];

export function isVocabularyLayout(value: unknown): value is VocabularyLayout {
  return VOCABULARY_LAYOUTS.some(layout => layout === value);
}
