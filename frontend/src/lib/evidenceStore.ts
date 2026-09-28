import fs from "fs";
import path from "path";

export function getEvidenceRootDir(): string {
  const envPath = process.env.EVIDENCE_ROOT;
  const projectRootEvidence = path.resolve(process.cwd(), "..", "evidence");
  const preferredPath = envPath && envPath.trim() ? path.resolve(envPath.trim()) : projectRootEvidence;

  try {
    if (!fs.existsSync(preferredPath)) {
      fs.mkdirSync(preferredPath, { recursive: true });
    }
    return preferredPath;
  } catch (err) {
    console.warn(`Preferred EVIDENCE_ROOT path '${preferredPath}' could not be created/accessed. Falling back to project root 'evidence' directory.`);
    try {
      if (!fs.existsSync(projectRootEvidence)) {
        fs.mkdirSync(projectRootEvidence, { recursive: true });
      }
      return projectRootEvidence;
    } catch (e) {
      const publicUploads = path.resolve(process.cwd(), "public", "uploads");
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
