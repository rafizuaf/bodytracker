import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { hasValidSession } from "@/lib/auth/session";

export async function POST(request: Request): Promise<NextResponse> {
  const ok = await hasValidSession();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const stillOk = await hasValidSession();
        if (!stillOk) throw new Error("Not authenticated");
        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/heic",
            "image/heif",
          ],
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ at: Date.now() }),
        };
      },
      onUploadCompleted: async () => {
        // Intentionally no-op: does not fire on localhost.
        // DB write happens via attachPhotoAction after client upload resolves.
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 400 },
    );
  }
}
