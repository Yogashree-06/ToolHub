export interface ParsedSkillMd {
  /** Original, unmodified skill.md text (possibly already truncated by the caller for size limits). */
  raw: string;
  /** Text of the first level-1 heading, if any. */
  title: string | null;
  /** Section body text keyed by lowercased, trimmed heading text (e.g. "overview", "features"). */
  sections: Map<string, string>;
}

/**
 * Tolerantly splits skill.md content into sections keyed by Markdown ATX
 * headings (# / ## / ###...). Never throws: unrecognized structure simply
 * results in fewer/looser sections rather than a parse failure.
 */
export function parseSkillMd(content: string): ParsedSkillMd {
  const sections = new Map<string, string>();
  let title: string | null = null;

  try {
    const lines = content.split(/\r?\n/);
    // Text before the first heading is kept under the "" key so callers can use it as a fallback intro.
    let currentKey: string | null = '';
    let currentLines: string[] = [];

    const flush = () => {
      if (currentKey !== null) {
        const existing = sections.get(currentKey);
        const body = currentLines.join('\n').trim();
        sections.set(currentKey, existing ? `${existing}\n${body}` : body);
      }
      currentLines = [];
    };

    for (const line of lines) {
      const headingMatch = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
      if (headingMatch) {
        flush();
        const level = headingMatch[1].length;
        const headingText = headingMatch[2].trim();
        if (level === 1 && !title) {
          title = headingText;
        }
        currentKey = headingText.toLowerCase();
        continue;
      }
      currentLines.push(line);
    }
    flush();
  } catch {
    // Fall through with whatever was parsed so far; raw content is always preserved.
  }

  return { raw: content, title, sections };
}
