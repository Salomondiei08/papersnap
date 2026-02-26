"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShareLinkButton() {
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button className="w-full sm:w-auto" onClick={handleClick}>
      <Share2 className="mr-2 h-4 w-4" />
      {copied ? "Link copied" : "Share link"}
    </Button>
  );
}
