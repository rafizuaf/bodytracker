"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { toast } from "sonner";
import { ImagePlus, Trash2 } from "lucide-react";

import {
  attachPhotoAction,
  removePhotoAction,
} from "@/lib/actions/measurements";
import type { MeasurementPhoto, PhotoView } from "@/lib/db/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

async function resizeToWebp(file: File, maxEdge = 1600): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("WebP encode failed"))),
      "image/webp",
      0.85,
    );
  });
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", {
    type: "image/webp",
  });
}

export function PhotoUploader({
  date,
  photos,
}: {
  date: string;
  photos: MeasurementPhoto[];
}) {
  const router = useRouter();
  const [view, setView] = useState<PhotoView>("front");
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);

  async function onFile(fileList: FileList | null) {
    if (!fileList?.length) return;
    setUploading(true);
    try {
      for (const original of Array.from(fileList)) {
        const file = await resizeToWebp(original);
        const pathname = `bodytracker/${date}/${view}-${Date.now()}.webp`;
        const blob = await upload(pathname, file, {
          access: "private",
          handleUploadUrl: "/api/photos/upload",
          contentType: "image/webp",
          clientPayload: JSON.stringify({ date, view }),
        });

        const result = await attachPhotoAction({
          date,
          blobUrl: blob.url,
          pathname: blob.pathname,
          view,
          contentType: blob.contentType ?? "image/webp",
          size: file.size,
        });
        if (result.error) {
          toast.error(result.error);
        } else {
          toast.success("Photo uploaded");
        }
      }
      startTransition(() => router.refresh());
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Upload failed — check BLOB_READ_WRITE_TOKEN",
      );
    } finally {
      setUploading(false);
    }
  }

  function onRemove(photoId: string) {
    startTransition(async () => {
      const result = await removePhotoAction(date, photoId);
      if (result.error) toast.error(result.error);
      else toast.success("Photo removed");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Progress photos</CardTitle>
        <CardDescription>
          Images are resized to WebP and stored privately on Vercel Blob.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">View</p>
            <Select
              value={view}
              onValueChange={(v) => setView((v ?? "front") as PhotoView)}
              items={{
                front: "Front",
                side: "Side",
                back: "Back",
                other: "Other",
              }}
            >
              <SelectTrigger className="w-35">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="front">Front</SelectItem>
                <SelectItem value="side">Side</SelectItem>
                <SelectItem value="back">Back</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="inline-flex cursor-pointer">
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={uploading || pending}
              onChange={(e) => {
                void onFile(e.target.files);
                e.target.value = "";
              }}
            />
            <span className="inline-flex h-10 items-center gap-1.5 border border-border bg-secondary px-4 text-xs font-semibold tracking-widest text-secondary-foreground uppercase hover:bg-secondary/80">
              <ImagePlus className="size-3.5" />
              {uploading ? "Uploading…" : "Add photos"}
            </span>
          </label>
        </div>

        {photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">No photos yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <li
                key={photo.id}
                className="group relative overflow-hidden rounded-xl border bg-muted/30"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/photos/proxy?url=${encodeURIComponent(photo.blobUrl)}`}
                  alt={`${photo.view} ${date}`}
                  className="aspect-[3/4] w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">
                    {photo.view}
                  </span>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => onRemove(photo.id)}
                    disabled={pending}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
