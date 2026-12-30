"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyableCredential({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return <div className="project-credential-field"><span><strong>{label}:</strong> <span className="project-credential-value">{value}</span></span><button type="button" onClick={copyValue} aria-label={`Copy ${label.toLowerCase()}`} title={`Copy ${label.toLowerCase()}`}>{copied ? <Check size={14} /> : <Copy size={14} />}</button></div>;
}
