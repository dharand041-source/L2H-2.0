'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface DocxRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export type DocxPreviewBlock =
  | { type: 'heading'; level: number; align?: string; runs: DocxRun[] }
  | { type: 'paragraph'; align?: string; runs: DocxRun[] }
  | { type: 'list_item'; align?: string; runs: DocxRun[] }
  | { type: 'table'; rows: string[][] };

interface PreviewPayload {
  ok: boolean;
  preview_type: 'PDF' | 'DOCX' | 'TXT' | string;
  page_count?: number;
  current_page?: number;
  zoom?: number;
  width?: number;
  height?: number;
  image_data_url?: string;
  blocks?: DocxPreviewBlock[];
  truncated?: boolean;
  file_name?: string;
  file_type?: string;
  file_size_bytes?: number;
  created_at?: string;
  error?: string;
}

interface ResumeDocumentPreviewProps {
  resumeId?: string | null;
  fileName?: string;
  fileType?: string;
  fileSizeBytes?: number;
  uploadedAt?: string;
  processingStatus?: string;
  isProcessing?: boolean;
  localPdfBlobUrl?: string | null;
  fallbackBlocks?: DocxPreviewBlock[] | null;
  onRequestReplace: () => void;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderRuns(runs: DocxRun[]) {
  return runs.map((run, idx) => {
    const classes = [
      run.bold ? 'font-bold' : '',
      run.italic ? 'italic' : '',
      run.underline ? 'underline' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <span key={idx} className={classes || undefined}>
        {run.text}
      </span>
    );
  });
}

function alignClass(align?: string): string {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  if (align === 'justify') return 'text-justify';
  return 'text-left';
}

export const ResumeDocumentPreview: React.FC<ResumeDocumentPreviewProps> = ({
  resumeId,
  fileName,
  fileType,
  fileSizeBytes,
  isProcessing = false,
  localPdfBlobUrl,
  fallbackBlocks,
  onRequestReplace,
}) => {
  const [page, setPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1.25);
  const [fitMode, setFitMode] = useState<'width' | 'page'>('width');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  // Reset to page 1 whenever the active resume changes
  useEffect(() => {
    setPage(1);
    setError(null);
    setDownloadNote(null);
  }, [resumeId]);

  const fetchPreview = useCallback(
    async (targetPage: number, targetZoom: number) => {
      if (!resumeId || resumeId.startsWith('local-')) {
        if (fallbackBlocks && fallbackBlocks.length > 0 && (fileType || '').toUpperCase() !== 'PDF') {
          setPreview({
            ok: true,
            preview_type: (fileType || 'DOCX').toUpperCase(),
            page_count: 1,
            current_page: 1,
            blocks: fallbackBlocks,
            file_name: fileName,
            file_type: fileType,
          });
        } else {
          setPreview(null);
        }
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/r4/resumes/${encodeURIComponent(resumeId)}/preview?page=${targetPage}&zoom=${targetZoom}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        const detail = data?.detail || data;
        if (!res.ok || !detail?.ok) {
          if (fallbackBlocks && fallbackBlocks.length > 0 && (fileType || '').toUpperCase() !== 'PDF') {
            setPreview({
              ok: true,
              preview_type: (fileType || 'DOCX').toUpperCase(),
              page_count: 1,
              current_page: 1,
              blocks: fallbackBlocks,
              file_name: fileName,
              file_type: fileType,
            });
            return;
          }
          setPreview(null);
          if (!localPdfBlobUrl) {
            setError(
              detail?.error ||
                data?.error ||
                'Document preview is temporarily unavailable for this resume.'
            );
          }
          return;
        }
        setPreview(detail);
      } catch {
        setPreview(null);
        if (!localPdfBlobUrl) {
          setError('Unable to load document preview right now. Please try again.');
        }
      } finally {
        setLoading(false);
      }
    },
    [resumeId, fallbackBlocks, fileName, fileType, localPdfBlobUrl]
  );

  useEffect(() => {
    fetchPreview(page, zoom);
  }, [fetchPreview, page, zoom]);

  const handleOpenOriginal = async () => {
    if (!resumeId) return;
    if (resumeId.startsWith('local-') && localPdfBlobUrl) {
      window.open(localPdfBlobUrl, '_blank', 'noopener,noreferrer');
      setDownloadNote('Opened your current session PDF document.');
      return;
    }
    setDownloading(true);
    setDownloadNote(null);
    try {
      const res = await fetch(`/api/r4/resumes/${encodeURIComponent(resumeId)}/download-url`);
      const data = await res.json();
      if (!res.ok || !data?.download_url) {
        if (localPdfBlobUrl) {
          window.open(localPdfBlobUrl, '_blank', 'noopener,noreferrer');
          setDownloadNote('Opened local session copy of your resume.');
          return;
        }
        setDownloadNote(data?.detail || data?.error || 'Could not authorize original resume download.');
        return;
      }
      window.open(data.download_url, '_blank', 'noopener,noreferrer');
      setDownloadNote(`Opened authorized private download (link expires in ${data.expires_in_seconds || 60}s).`);
    } catch {
      setDownloadNote('Failed to request private download link.');
    } finally {
      setDownloading(false);
    }
  };

  const resolvedFileName = preview?.file_name || fileName || 'Uploaded Resume';
  const resolvedFileType = (preview?.file_type || fileType || 'PDF').toUpperCase();
  const resolvedSize = formatBytes(preview?.file_size_bytes || fileSizeBytes);
  const pageCount = preview?.page_count || 1;
  const currentPage = preview?.current_page || page;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Compact Single-Bar Viewer Toolbar (no wrapping metadata header above preview) */}
      <div className="px-4 py-3 border-b border-slate-200 bg-[#F8FAFC] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {resolvedFileType === 'PDF' ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous PDF page"
                className="rounded-xl h-8 px-2 text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-xs font-bold text-[#1E293B] px-1 whitespace-nowrap">
                Page {currentPage} / {pageCount}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || currentPage >= pageCount}
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                aria-label="Next PDF page"
                className="rounded-xl h-8 px-2 text-xs"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <span className="text-xs font-bold text-[#1E293B] inline-flex items-center gap-1.5 whitespace-nowrap">
              <FileText className="w-3.5 h-3.5 text-[#4F46E5]" />
              {resolvedFileType} Preview
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || zoom <= 0.75}
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            className="rounded-xl h-8 px-2 text-xs"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          <span className="text-xs font-bold text-[#1E293B] min-w-[40px] text-center whitespace-nowrap">
            {Math.round((zoom / 1.25) * 100)}%
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || zoom >= 2.25}
            onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            className="rounded-xl h-8 px-2 text-xs"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>

          {resolvedFileType === 'PDF' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFitMode((m) => (m === 'width' ? 'page' : 'width'))}
              className="rounded-xl h-8 px-2.5 text-xs font-bold whitespace-nowrap"
            >
              {fitMode === 'width' ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 mr-1" /> Fit Page
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 mr-1" /> Fit Width
                </>
              )}
            </Button>
          )}

          {resumeId && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenOriginal}
              disabled={downloading}
              title={`Download ${resolvedFileName}${resolvedSize ? ` (${resolvedSize})` : ''}`}
              className="rounded-xl h-8 px-2.5 text-xs font-bold whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              {downloading ? 'Opening...' : 'Original'}
            </Button>
          )}

          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={onRequestReplace}
            disabled={isProcessing}
            className="rounded-xl h-8 px-3 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 mr-1" />
            Replace
          </Button>
        </div>
        </div>

        {downloadNote && (
          <div className="text-[11px] font-semibold text-[#4F46E5]">{downloadNote}</div>
        )}
      </div>

      {/* Document Rendering Viewport */}
      <div className="p-4 sm:p-6 bg-[#EAEAFB]/55 max-h-[720px] overflow-auto">
        {loading || isProcessing ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
            <p className="text-xs font-bold text-[#1E293B]">
              {isProcessing ? 'Processing uploaded resume...' : 'Rendering original document preview...'}
            </p>
          </div>
        ) : preview?.ok && preview.preview_type === 'PDF' && preview.image_data_url ? (
          <div className="flex flex-col items-center">
            <div
              className={`bg-white border border-slate-300 shadow-md rounded-lg overflow-hidden ${
                fitMode === 'width' ? 'w-full max-w-3xl' : 'max-w-full'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.image_data_url}
                alt={`${resolvedFileName} page ${currentPage}`}
                className={
                  fitMode === 'width'
                    ? 'w-full h-auto block'
                    : 'max-h-[640px] w-auto mx-auto block'
                }
              />
            </div>
          </div>
        ) : preview?.ok && Array.isArray(preview.blocks) ? (
          <div
            className="bg-white border border-slate-200 shadow-sm rounded-xl mx-auto p-6 sm:p-10 space-y-3 text-[#1E293B] transition-all"
            style={{
              maxWidth: '780px',
              fontSize: `${Math.round((zoom / 1.25) * 14)}px`,
            }}
          >
            {preview.blocks.map((block, bIdx) => {
              if (block.type === 'heading') {
                const headingSize =
                  block.level === 1
                    ? 'text-xl sm:text-2xl font-bold border-b border-slate-200 pb-2'
                    : block.level === 2
                    ? 'text-base sm:text-lg font-bold pt-2 border-b border-slate-100 pb-1'
                    : 'text-sm font-bold pt-1';
                return (
                  <div key={bIdx} className={`${headingSize} ${alignClass(block.align)}`}>
                    {renderRuns(block.runs)}
                  </div>
                );
              }
              if (block.type === 'list_item') {
                return (
                  <div key={bIdx} className={`pl-5 relative leading-relaxed ${alignClass(block.align)}`}>
                    <span className="absolute left-1.5 top-0 font-bold text-[#4F46E5]">&bull;</span>
                    {renderRuns(block.runs)}
                  </div>
                );
              }
              if (block.type === 'table') {
                return (
                  <div key={bIdx} className="overflow-x-auto py-2">
                    <table className="w-full border-collapse border border-slate-200 text-xs">
                      <tbody>
                        {block.rows.map((row, rIdx) => (
                          <tr key={rIdx} className={rIdx === 0 ? 'bg-[#F8FAFC] font-semibold' : ''}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="border border-slate-200 px-3 py-2 align-top">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              }
              return (
                <p key={bIdx} className={`leading-relaxed ${alignClass(block.align)}`}>
                  {renderRuns(block.runs)}
                </p>
              );
            })}

            {preview.truncated && (
              <div className="pt-3 border-t border-slate-200 text-xs text-[#475569]">
                Preview truncated for display speed on a large document. Use &ldquo;View / Download Original&rdquo; to inspect the full file.
              </div>
            )}
          </div>
        ) : localPdfBlobUrl && resolvedFileType === 'PDF' ? (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-[#475569] text-center">
              Displaying local session PDF preview while server preview is offline.
            </div>
            <object
              data={localPdfBlobUrl}
              type="application/pdf"
              className="w-full h-[600px] rounded-xl border border-slate-300 bg-white"
            >
              <p className="p-6 text-center text-xs text-[#475569]">
                Your browser cannot display embedded PDF objects inline. Use View / Download Original or retry server preview.
              </p>
            </object>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 max-w-lg mx-auto">
            <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
            <h3 className="font-display text-base font-bold uppercase text-[#1E293B]">
              Document Preview Unavailable
            </h3>
            <p className="text-xs text-[#475569]">
              {error ||
                'Upload a PDF, DOCX, or TXT resume to preview your original document formatting here.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {resumeId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fetchPreview(page, zoom)}
                  className="rounded-xl text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry Preview
                </Button>
              )}
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={onRequestReplace}
                className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold"
              >
                Upload New Resume
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
