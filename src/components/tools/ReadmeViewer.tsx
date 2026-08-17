import { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

interface ReadmeViewerProps {
  content: string;
}

/** Renders README Markdown as sanitized HTML; content is treated as untrusted. */
export function ReadmeViewer({ content }: ReadmeViewerProps) {
  const safeHtml = useMemo(() => {
    try {
      const rawHtml = marked.parse(content, { async: false }) as string;
      return DOMPurify.sanitize(rawHtml);
    } catch {
      const escaped = content
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
      return `<p>${escaped}</p>`;
    }
  }, [content]);

  return <div className="readme-content" dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
