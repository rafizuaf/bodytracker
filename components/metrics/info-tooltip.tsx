"use client";

import { Info } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function InfoTooltip({
  content,
  label = "More information",
  className,
  side = "top",
}: {
  content: string;
  label?: string;
  className?: string;
  side?: "top" | "bottom" | "left" | "right";
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        className={cn(
          "inline-flex shrink-0 rounded-full text-muted-foreground/70 outline-none hover:text-muted-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30",
          className,
        )}
        aria-label={label}
      >
        <Info className="size-3.5" aria-hidden />
      </TooltipTrigger>
      <TooltipContent
        side={side}
        className="max-w-xs text-left font-normal leading-relaxed normal-case whitespace-normal"
      >
        {content}
      </TooltipContent>
    </Tooltip>
  );
}
