import { describe, expect, it } from 'vitest';
import { parseSkillMd } from '../SkillMdParser';
import { generateDescription } from '../DescriptionGenerator';

describe('generateDescription', () => {
  it('prefers an Overview section over other content', () => {
    const parsed = parseSkillMd(
      [
        '# Azure DevOps',
        '',
        '## Overview',
        '',
        'Integrates with Azure DevOps for repository, work item and pipeline management.',
        '',
        '## Features',
        '',
        '- Work item management',
        '- Repository operations',
      ].join('\n'),
    );

    const description = generateDescription(parsed);
    expect(description).toContain('Integrates with Azure DevOps');
    expect(description).not.toContain('Work item management');
  });

  it('strips markdown syntax from the generated description', () => {
    const parsed = parseSkillMd('## Description\n\nUses **bold**, _italic_, `code`, and a [link](https://example.com).');
    const description = generateDescription(parsed);
    expect(description).not.toMatch(/[*_`[\]]/);
    expect(description).toContain('link');
  });

  it('limits the description to at most 3 sentences', () => {
    const parsed = parseSkillMd(
      '## Summary\n\nOne. Two. Three. Four. Five.',
    );
    const description = generateDescription(parsed);
    const sentenceCount = (description.match(/\./g) ?? []).length;
    expect(sentenceCount).toBeLessThanOrEqual(3);
  });

  it('falls back to the preamble when no recognized section exists', () => {
    const parsed = parseSkillMd('Just some free-floating description text without any heading.');
    expect(generateDescription(parsed)).toContain('free-floating description text');
  });

  it('falls back to "No metadata available." when content is empty', () => {
    const parsed = parseSkillMd('');
    expect(generateDescription(parsed)).toBe('No metadata available.');
  });

  it('truncates very long source text to a reasonable length', () => {
    const longSentence = `${'word '.repeat(200)}.`;
    const parsed = parseSkillMd(`## Overview\n\n${longSentence}`);
    const description = generateDescription(parsed);
    expect(description.length).toBeLessThanOrEqual(330);
  });
});
