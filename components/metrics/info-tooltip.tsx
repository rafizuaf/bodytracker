"use client";

import { Info } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  const triggerClassName = cn(
    "inline-flex shrink-0 rounded-full text-muted-foreground/70 outline-none hover:text-muted-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30",
    className,
  );

  return (
    <>
      <span className="hidden sm:inline-flex">
        <Tooltip>
          <TooltipTrigger className={triggerClassName} aria-label={label}>
            <Info className="size-3.5" aria-hidden />
          </TooltipTrigger>
          <TooltipContent
            side={side}
            className="max-w-xs text-left font-normal leading-relaxed normal-case whitespace-normal"
          >
            {content}
          </TooltipContent>
        </Tooltip>
      </span>

      <span className="inline-flex sm:hidden">
        <Popover>
          <PopoverTrigger className={triggerClassName} aria-label={label}>
            <Info className="size-3.5" aria-hidden />
          </PopoverTrigger>
          <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] p-3">
            <PopoverHeader>
              <PopoverTitle className="normal-case tracking-normal">
                {label}
              </PopoverTitle>
              <PopoverDescription className="mt-1 text-left leading-relaxed">
                {content}
              </PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      </span>
    </>
  );
}
