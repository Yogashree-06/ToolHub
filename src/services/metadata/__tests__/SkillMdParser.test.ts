import { describe, expect, it } from 'vitest';
import { parseSkillMd } from '../SkillMdParser';

describe('parseSkillMd', () => {
  it('extracts the first level-1 heading as the title', () => {
    const parsed = parseSkillMd('# Azure DevOps\n\nSome intro text.\n');
    expect(parsed.title).toBe('Azure DevOps');
  });

  it('splits content into sections keyed by lowercased heading text', () => {
    const content = [
      '# Azure DevOps',
      '',
      '## Overview',
      '',
      'Integrates with Azure DevOps.',
      '',
      '## Features',
      '',
      '- Work items',
      '- Pipelines',
    ].join('\n');

    const parsed = parseSkillMd(content);
    expect(parsed.sections.get('overview')).toContain('Integrates with Azure DevOps.');
    expect(parsed.sections.get('features')).toContain('Work items');
  });

  it('keeps preamble text (before any heading) under the "" key', () => {
    const parsed = parseSkillMd('Just a paragraph with no heading at all.');
    expect(parsed.sections.get('')).toBe('Just a paragraph with no heading at all.');
    expect(parsed.title).toBeNull();
  });

  it('does not throw on malformed/unusual markdown', () => {
    const weird = '### \n\n#####NoSpaceAfterHash\n\n<<<>>> not markdown at all {{{ }}}';
    expect(() => parseSkillMd(weird)).not.toThrow();
  });

  it('preserves the raw content unchanged', () => {
    const content = '# Title\n\nBody text.';
    expect(parseSkillMd(content).raw).toBe(content);
  });
});
