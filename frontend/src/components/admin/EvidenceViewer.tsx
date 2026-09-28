"use client";

import { useState } from "react";
import { EvidenceItem } from "@/types";
import {
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  Play,
  Eye,
  AlertCircle,
  Download,
  Loader2,
  X,
  Maximize2,
  FileCheck,
} from "lucide-react";

interface EvidenceViewerProps {
  evidenceFiles?: EvidenceItem[];
  imageUrl?: string | null;
  complaintId?: string;
  citizenName?: string;
}

export function EvidenceViewer({
  evidenceFiles = [],
  imageUrl,
  complaintId,
  citizenName,
}: EvidenceViewerProps) {
  const [selectedEnlargedImage, setSelectedEnlargedImage] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [failedFileIds, setFailedFileIds] = useState<Record<string, boolean>>({});
  const [loadingVideoIds, setLoadingVideoIds] = useState<Record<string, boolean>>({});

  // Construct items list: combine evidenceFiles array and legacy imageUrl if present
  const allItems: Array<EvidenceItem & { isLegacyImage?: boolean }> = [...evidenceFiles];

  if (imageUrl && !allItems.some((item) => item.filePath === imageUrl || item.url === imageUrl)) {
    allItems.unshift({
      id: "legacy_img_01",
      fileName: "Complaint_Attached_Photo.jpg",
      fileType: "image/jpeg",
      filePath: imageUrl,
      fileSize: 0,
      uploadedAt: new Date().toISOString(),
      url: imageUrl,
      isLegacyImage: true,
    });
  }

  const getServeUrl = (item: EvidenceItem): string => {
    if (item.url) return item.url;
    if (item.filePath.startsWith("http://") || item.filePath.startsWith("https://")) {
      return item.filePath;
    }
    return `/api/evidence/file?filePath=${encodeURIComponent(item.filePath)}`;
  };

  const handleImageError = (id: string) => {
    setFailedFileIds((prev) => ({ ...prev, [id]: true }));
  };

  if (allItems.length === 0) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
        <FileText className="w-8 h-8 text-slate-400 mx-auto" />
        <p className="font-bold text-slate-700 dark:text-slate-300">No Evidence Attached</p>
        <p className="text-[11px] text-slate-400">
          No photos or video files were uploaded for this complaint.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
          Attached Evidence Files ({allItems.length})
        </span>
        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
          On-Demand Lazy Loading Enabled
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {allItems.map((item) => {
          const fileUrl = getServeUrl(item);
          const isVideo = item.fileType.startsWith("video/");
          const isImage = item.fileType.startsWith("image/") || (!isVideo && !item.fileType.includes("pdf"));
          const isFailed = failedFileIds[item.id];
          const isVideoActive = activeVideoId === item.id;
          const isVideoLoading = loadingVideoIds[item.id];

          return (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 truncate">
                  {isVideo ? (
                    <VideoIcon className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                  <span className="font-bold text-slate-900 dark:text-white truncate" title={item.fileName}>
                    {item.fileName}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                  {item.fileSize ? `${(item.fileSize / (1024 * 1024)).toFixed(2)} MB` : "File"}
                </span>
              </div>

              {/* Card Media Preview */}
              {isFailed ? (
                <div className="h-40 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 flex flex-col items-center justify-center p-4 text-center space-y-1">
                  <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300">File Unavailable</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    File missing or deleted from local disk storage path.
                  </span>
                </div>
              ) : isVideo ? (
                /* Lazy Loaded Video Player */
                <div className="relative h-44 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center group">
                  {!isVideoActive ? (
                    <div className="w-full h-full flex flex-col items-center justify-center space-y-2 bg-gradient-to-b from-slate-900 to-slate-950 p-4 text-center">
                      <div className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-lg shadow-red-600/30 transform group-hover:scale-110 transition-all cursor-pointer"
                        onClick={() => {
                          setLoadingVideoIds((prev) => ({ ...prev, [item.id]: true }));
                          setActiveVideoId(item.id);
                        }}
                      >
                        <Play className="w-6 h-6 ml-0.5 fill-current" />
                      </div>
                      <span className="text-xs font-bold text-white">Click to Load &amp; Play Video</span>
                      <span className="text-[10px] text-slate-400">
                        Zero auto-download overhead • Streams via HTTP range
                      </span>
                    </div>
                  ) : (
                    <div className="relative w-full h-full">
                      {isVideoLoading && (
                        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center text-white space-y-2">
                          <Loader2 className="w-6 h-6 animate-spin text-red-500" />
                          <span className="text-xs font-medium">Buffering video stream...</span>
                        </div>
                      )}
                      <video
                        src={fileUrl}
                        controls
                        autoPlay
                        preload="auto"
                        className="w-full h-full object-contain"
                        onCanPlay={() => setLoadingVideoIds((prev) => ({ ...prev, [item.id]: false }))}
                        onError={() => handleImageError(item.id)}
                      />
                    </div>
                  )}
                </div>
              ) : (
                /* Lazy Loaded Image Preview */
                <div
                  className="relative h-44 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden group cursor-pointer"
                  onClick={() => setSelectedEnlargedImage(fileUrl)}
                >
                  <img
                    src={fileUrl}
                    alt={item.fileName}
                    loading="lazy"
                    className="w-full h-full object-contain bg-slate-950/40 group-hover:scale-105 transition-transform duration-300"
                    onError={() => handleImageError(item.id)}
                  />
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white space-x-2">
                    <Maximize2 className="w-5 h-5" />
                    <span className="text-xs font-bold">Enlarge Photo</span>
                  </div>
                </div>
              )}

              {/* Card Footer Info */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                <span className="font-mono text-[10px] truncate max-w-[200px]" title={item.filePath}>
                  {item.filePath}
                </span>
                <a
                  href={fileUrl}
                  download={item.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                  title="Download File"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Full-Screen Modal for Images */}
      {selectedEnlargedImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
          <div className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center justify-center">
            <button
              onClick={() => setSelectedEnlargedImage(null)}
              className="absolute -top-12 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={selectedEnlargedImage}
              alt="Enlarged Evidence"
              className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain border border-slate-700"
            />
          </div>
        </div>
      )}
    </div>
  );
}
