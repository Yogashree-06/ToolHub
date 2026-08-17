import { useState } from 'react';

interface CopyButtonProps {
  value: string;
}

export function CopyButton({ value }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      setFailed(true);
      window.setTimeout(() => setFailed(false), 2000);
    }
  }

  return (
    <button type="button" className="copy-button" onClick={handleCopy} aria-label="Copy relative tool path">
      {copied ? 'Copied!' : failed ? 'Copy unavailable' : 'Copy Path'}
    </button>
  );
}
