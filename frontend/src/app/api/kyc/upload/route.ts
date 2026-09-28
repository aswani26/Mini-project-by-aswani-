import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getKycRootDir, sanitizeFolderName, sanitizeFileName } from "@/lib/kycStore";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png", ".webp"]);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const userId = (formData.get("userId") as string) || (formData.get("citizenId") as string) || `citizen_${Date.now()}`;
    const citizenName = (formData.get("citizenName") as string) || "Citizen";
    const idProofType = (formData.get("idProofType") as string) || "Identity_Proof";

    // Extract file
    const file = formData.get("file") as File | null;

    if (!file || !(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "No document file provided for KYC." },
        { status: 400 }
      );
    }

    // Validate extension
    const ext = path.extname(file.name || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          success: false,
          message: `Invalid file format '${ext}'. Only PDF and image files (.pdf, .jpg, .jpeg, .png, .webp) are accepted.`,
        },
        { status: 400 }
      );
    }

    // 1. Resolve and create Local KYC Directory
    const kycRootDir = getKycRootDir();
    const safeCitizenFolder = `${sanitizeFolderName(citizenName)}_${sanitizeFolderName(userId)}`;
    const targetFolder = path.join(kycRootDir, safeCitizenFolder);

    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    // 2. Write file atomically to disk
    const timestamp = Date.now();
    const rawName = file.name || `kyc_doc_${timestamp}${ext}`;
    const safeName = `${sanitizeFolderName(idProofType)}_${timestamp}_${sanitizeFileName(rawName)}`;
    const filePathOnDisk = path.join(targetFolder, safeName);
    const relativeFilePath = `kyc_documents/${safeCitizenFolder}/${safeName}`;
    const publicUrl = `/api/kyc/file?filePath=${encodeURIComponent(relativeFilePath)}`;

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    try {
      fs.writeFileSync(filePathOnDisk, buffer);
    } catch (diskErr: any) {
      console.error("Failed to write KYC document file to disk:", diskErr);
      return NextResponse.json(
        {
          success: false,
          message: `Failed to save KYC file '${file.name}' to disk.`,
          error: diskErr?.message || String(diskErr),
        },
        { status: 500 }
      );
    }

    const docMetadata = {
      kycDocumentUrl: publicUrl,
      kycDocumentPath: relativeFilePath,
      kycDocumentName: safeName,
      kycDocumentType: file.type || (ext === ".pdf" ? "application/pdf" : "image/jpeg"),
      kycDocumentSize: file.size,
      kycDocumentUploadedAt: new Date().toISOString(),
    };

    // 3. Document successfully written to local disk
    return NextResponse.json({
      success: true,
      message: "KYC Document uploaded and saved successfully.",
      ...docMetadata,
    });
  } catch (error: any) {
    console.error("KYC upload API error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error during KYC document upload." },
      { status: 500 }
    );
  }
}
