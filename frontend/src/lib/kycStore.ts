import fs from "fs";
import path from "path";

export function getKycRootDir(): string {
  const envPath = process.env.KYC_ROOT;
  const projectRootKyc = path.resolve(process.cwd(), "..", "kyc_documents");
  const preferredPath = envPath && envPath.trim() ? path.resolve(envPath.trim()) : projectRootKyc;

  try {
    if (!fs.existsSync(preferredPath)) {
      fs.mkdirSync(preferredPath, { recursive: true });
    }
    return preferredPath;
  } catch (err) {
    console.warn(`Preferred KYC_ROOT path '${preferredPath}' could not be created. Falling back to project root 'kyc_documents' directory.`);
    try {
      if (!fs.existsSync(projectRootKyc)) {
        fs.mkdirSync(projectRootKyc, { recursive: true });
      }
      return projectRootKyc;
    } catch (e) {
      const publicUploads = path.resolve(process.cwd(), "public", "kyc_uploads");
      if (!fs.existsSync(publicUploads)) {
        fs.mkdirSync(publicUploads, { recursive: true });
      }
      return publicUploads;
    }
  }
}

export function sanitizeFolderName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
}

export function sanitizeFileName(fileName: string): string {
  const basename = path.basename(fileName);
  return basename.replace(/[^a-zA-Z0-9_.-]/g, "_");
}
