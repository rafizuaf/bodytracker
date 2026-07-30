import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <h2 className="font-heading text-2xl font-semibold">Not found</h2>
      <p className="text-sm text-muted-foreground">
        That entry or page does not exist.
      </p>
      <Button render={<Link href="/" />} nativeButton={false}>
        Back home
      </Button>
    </div>
  );
}
