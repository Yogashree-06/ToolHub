import type { ParsedSkillMd } from './SkillMdParser';

const CANDIDATE_SECTION_NAMES = ['description', 'overview', 'summary'];
const MAX_SENTENCES = 3;
const MAX_LENGTH = 320;
// Hard cap applied before any regex-based processing so pathological input
// (e.g. a huge section with no sentence-ending punctuation) can't cause
// quadratic-time backtracking; only the first sentences matter anyway.
const MAX_SOURCE_TEXT_LENGTH = 4000;

/** Removes Markdown syntax, leaving plain readable text. */
function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}[-*+]\s+/gm, '')
    .replace(/^\s{0,3}\d+[.)]\s+/gm, '')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSentences(text: string): string[] {
  // A linear split (no repeated backtracking quantifiers) instead of a
  // greedy-match regex, which can degrade badly on long punctuation-free text.
  const parts = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : text.trim() ? [text.trim()] : [];
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLength).trim()}...`;
}

/**
 * Deterministically generates a short (1-3 sentence) description from parsed
 * skill.md content. Prefers an explicit Description/Overview/Summary section,
 * falling back to the first meaningful paragraph. Never calls an external API.
 */
export function generateDescription(parsed: ParsedSkillMd): string {
  let sourceText = '';
  for (const sectionName of CANDIDATE_SECTION_NAMES) {
    const section = parsed.sections.get(sectionName);
    if (section && section.trim()) {
      sourceText = section;
      break;
    }
  }

  if (!sourceText) {
    // Fall back to the text before the first heading (see SkillMdParser's "" key).
    const preamble = parsed.sections.get('');
    if (preamble && preamble.trim()) {
      sourceText = preamble;
    }
  }

  if (!sourceText) {
    // Last resort: fall back to whichever section has the most content.
    let longest = '';
    for (const section of parsed.sections.values()) {
      if (section.trim().length > longest.length) {
        longest = section.trim();
      }
    }
    sourceText = longest;
  }

  const cleaned = stripMarkdown(sourceText.slice(0, MAX_SOURCE_TEXT_LENGTH));
  if (!cleaned) {
    return 'No metadata available.';
  }

  const sentences = splitSentences(cleaned).slice(0, MAX_SENTENCES).join(' ');
  return truncate(sentences || cleaned, MAX_LENGTH);
}
