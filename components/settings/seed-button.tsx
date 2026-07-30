"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import { seedInitialEntryAction } from "@/lib/actions/seed";
import { Button } from "@/components/ui/button";

export function SeedButton() {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="secondary"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await seedInitialEntryAction();
          if (result.ok) {
            toast.success(
              `${result.message} · BMI ${result.checks?.bmi} / FFMI ${result.checks?.ffmi} / WHR ${result.checks?.whr}`,
            );
            router.refresh();
          } else {
            toast.error(result.message);
          }
        });
      }}
    >
      {pending ? "Seeding…" : "Seed Jul 13 + Jul 29 entries"}
    </Button>
  );
}
