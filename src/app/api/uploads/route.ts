import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";

const MAX_PUBLIC_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_PRIVATE_BYTES = 50 * 1024 * 1024; // 50MB

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const visibility = String(formData.get("visibility") || "public");
    const folder = String(formData.get("folder") || "uploads");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (visibility === "private" && !user.isAdmin) {
      return NextResponse.json(
        { error: "Only administrators can upload private product files." },
        { status: 403 }
      );
    }

    if (!user.isAdmin && folder !== "chat") {
      return NextResponse.json(
        { error: "Customers can only upload support chat attachments." },
        { status: 403 }
      );
    }

    const limit = visibility === "private" ? MAX_PRIVATE_BYTES : MAX_PUBLIC_BYTES;
    if (file.size > limit) {
      return NextResponse.json(
        { error: `File exceeds maximum size limit (${Math.round(limit / 1024 / 1024)}MB).` },
        { status: 400 }
      );
    }

    const saved = await saveUploadedFile(
      file,
      visibility === "private" ? "private" : "public",
      folder
    );

    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
