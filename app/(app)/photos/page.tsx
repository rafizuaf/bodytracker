import Link from "next/link";

import { listMeasurements } from "@/lib/db/dal";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Photos" };

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; a?: string; b?: string }>;
}) {
  const { view = "front", a, b } = await searchParams;
  const measurements = await listMeasurements({ order: -1 });

  const withPhotos = measurements.filter((m) => (m.photos?.length ?? 0) > 0);
  const allPhotos = withPhotos.flatMap((m) =>
    (m.photos ?? []).map((p) => ({ ...p, date: m.date })),
  );

  const filtered =
    view === "all"
      ? allPhotos
      : allPhotos.filter((p) => p.view === view);

  const compareA = allPhotos.find(
    (p) => p.date === a && p.view === (view === "all" ? p.view : view),
  );
  const compareB = allPhotos.find(
    (p) => p.date === b && p.view === (compareA?.view ?? view),
  );

  const views = ["front", "side", "back", "other", "all"] as const;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Gallery
        </p>
        <h1 className="font-heading text-3xl font-semibold">Photos</h1>
        <p className="text-sm text-muted-foreground">
          Timeline and view-matched side-by-side comparison.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {views.map((v) => (
          <Link
            key={v}
            href={`/photos?view=${v}${a ? `&a=${a}` : ""}${b ? `&b=${b}` : ""}`}
          >
            <Badge variant={view === v ? "default" : "outline"}>{v}</Badge>
          </Link>
        ))}
      </div>

      {(a || b) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Side-by-side</CardTitle>
            <CardDescription>
              Matching {compareA?.view ?? view} view
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <CompareSlot photo={compareA} label={a ?? "A"} />
            <CompareSlot photo={compareB} label={b ?? "B"} />
          </CardContent>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>No photos</CardTitle>
            <CardDescription>
              Upload from an entry detail page after saving measurements.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((photo) => (
            <li key={photo.id} className="overflow-hidden rounded-xl border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/photos/proxy?url=${encodeURIComponent(photo.blobUrl)}`}
                alt={`${photo.view} ${photo.date}`}
                className="aspect-[3/4] w-full object-cover"
              />
              <div className="flex items-center justify-between gap-2 p-2 text-xs">
                <Link
                  href={`/log/${photo.date}`}
                  className="font-medium hover:underline"
                >
                  {photo.date}
                </Link>
                <div className="flex gap-2">
                  <Link
                    href={`/photos?view=${photo.view}&a=${photo.date}${b ? `&b=${b}` : ""}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Set A
                  </Link>
                  <Link
                    href={`/photos?view=${photo.view}${a ? `&a=${a}` : ""}&b=${photo.date}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Set B
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CompareSlot({
  photo,
  label,
}: {
  photo?: { blobUrl: string; date: string; view: string };
  label: string;
}) {
  if (!photo) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
        Pick {label}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/photos/proxy?url=${encodeURIComponent(photo.blobUrl)}`}
        alt={`${photo.view} ${photo.date}`}
        className="aspect-[3/4] w-full object-cover"
      />
      <p className="p-2 text-center text-sm font-medium">{photo.date}</p>
    </div>
  );
}
