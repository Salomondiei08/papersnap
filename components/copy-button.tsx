"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

type CopyButtonProps = {
  label?: string;
  text: string;
};

export function CopyButton({ label = "Copy", text }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button
      aria-label={copied ? "Copied" : label}
      className="min-h-10 px-3"
      variant="outline"
      onClick={handleCopy}
    >
      {copied ? (
        <>
          <Check className="mr-1.5 h-4 w-4 text-[var(--accent)]" />
          Copied
        </>
      ) : (
        <>
          <Copy className="mr-1.5 h-4 w-4" />
          {label}
        </>
      )}
    </Button>
  );
}
