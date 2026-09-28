import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getKycRootDir } from "@/lib/kycStore";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedPath = searchParams.get("filePath") || searchParams.get("path");

    if (!requestedPath) {
      return NextResponse.json(
        { success: false, message: "Missing required query parameter: filePath" },
        { status: 400 }
      );
    }

    const kycRootDir = getKycRootDir();

    // Clean relative path (remove leading 'kyc_documents/' if supplied)
    let cleanRelative = requestedPath.replace(/\\/g, "/");
    if (cleanRelative.startsWith("kyc_documents/")) {
      cleanRelative = cleanRelative.substring("kyc_documents/".length);
    }

    // Resolve full target path
    const fullPath = path.resolve(kycRootDir, cleanRelative);

    // SECURITY CHECK: Prevent Path Traversal (e.g. ../../Windows)
    if (!fullPath.startsWith(kycRootDir)) {
      return NextResponse.json(
        { success: false, message: "Access denied: Path traversal detected." },
        { status: 403 }
      );
    }

    // Gracefully handle missing file
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      return NextResponse.json(
        { success: false, message: "KYC Document file not found on disk." },
        { status: 404 }
      );
    }

    const stats = fs.statSync(fullPath);
    const fileSize = stats.size;
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    const fileBuffer = fs.readFileSync(fullPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Length": String(fileSize),
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${path.basename(fullPath)}"`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error: any) {
    console.error("Error serving KYC document file:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Error reading KYC document file." },
      { status: 500 }
    );
  }
}
