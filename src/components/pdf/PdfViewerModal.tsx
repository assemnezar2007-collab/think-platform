import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { logActivity, recordPdfProgress } from '../../storage/dataLayer';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfPageCanvasProps {
  doc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  baseWidth: number;
  baseHeight: number;
  onVisible: (pageNumber: number) => void;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  doc,
  pageNumber,
  scale,
  baseWidth,
  baseHeight,
  onVisible,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const [shouldRender, setShouldRender] = useState<boolean>(pageNumber <= 3);
  const [renderedSize, setRenderedSize] = useState<{ w: number; h: number }>({
    w: Math.round(baseWidth * scale),
    h: Math.round(baseHeight * scale),
  });

  // Lazy load nearby pages & track current page while scrolling (Google Drive style)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldRender(true);
        }
      },
      { rootMargin: '900px 0px' }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            onVisible(pageNumber);
          }
        }
      },
      { threshold: [0.35, 0.6] }
    );

    loadObserver.observe(el);
    activeObserver.observe(el);

    return () => {
      loadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [pageNumber, onVisible]);

  // Render PDF page onto LTR canvas so Arabic glyphs NEVER reverse or overlap
  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;

    const draw = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }

      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const cssW = Math.floor(viewport.width);
        const cssH = Math.floor(viewport.height);
        setRenderedSize({ w: cssW, h: cssH });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // CRITICAL: Force LTR direction on 2D context so Chromium doesn't flip Arabic glyphs positioned by PDF.js
        ctx.direction = 'ltr';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
      }
    };

    void draw();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }
    };
  }, [doc, pageNumber, scale, shouldRender]);

  const placeholderW = Math.round(baseWidth * scale);
  const placeholderH = Math.round(baseHeight * scale);

  return (
    <div
      ref={containerRef}
      data-pdf-page={pageNumber}
      dir="ltr"
      onClick={(e) => e.stopPropagation()}
      className="relative overflow-hidden rounded-xl bg-white shadow-xl"
      style={{
        width: shouldRender ? `${renderedSize.w}px` : `${placeholderW}px`,
        minHeight: shouldRender ? `${renderedSize.h}px` : `${placeholderH}px`,
        direction: 'ltr',
      }}
    >
      <canvas
        ref={canvasRef}
        dir="ltr"
        style={{ direction: 'ltr' }}
        className="block max-w-none"
      />
      <div
        dir="rtl"
        className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-slate-900/65 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs"
      >
        {pageNumber}
      </div>
    </div>
  );
};

export const PdfViewerModal: React.FC = () => {
  const { activePdf, closePdf, pdfProgressMap, showToast } = useApp();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [baseDims, setBaseDims] = useState<{ w: number; h: number }>({ w: 595, h: 842 });
  const [scale, setScale] = useState<number>(1.2);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const existingProgress = activePdf ? pdfProgressMap.get(activePdf.id) : undefined;
  const isCompleted = Boolean(existingProgress?.completed);

  useEffect(() => {
    if (!activePdf) return;

    let cancelled = false;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
    setLoading(true);
    setError(null);
    setPdfDoc(null);
    setNumPages(activePdf.pages || 0);
    setCurrentPage(1);
    setPageInput('1');

    const loadingTask = pdfjsLib.getDocument({
      url: activePdf.url,
      cMapUrl: './pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: './pdfjs/standard_fonts/',
    });

    loadingTask.promise
      .then(async (doc) => {
        if (cancelled) {
          await doc.destroy();
          return;
        }
        loadedDoc = doc;
        const firstPage = await doc.getPage(1);
        if (cancelled) {
          await doc.destroy();
          return;
        }
        const vp = firstPage.getViewport({ scale: 1 });
        setBaseDims({ w: vp.width, h: vp.height });

        // Fit cleanly to viewport width (both desktop and mobile)
        const availW = window.innerWidth - (window.innerWidth < 640 ? 28 : 96);
        const fitScale =
          window.innerWidth < 768
            ? Math.max(0.45, Math.min(1.15, availW / vp.width))
            : Math.min(1.25, Math.max(0.95, availW / vp.width));
        setScale(+fitScale.toFixed(2));

        setNumPages(doc.numPages);
        setPdfDoc(doc);
        setLoading(false);

        void recordPdfProgress(activePdf.id, doc.numPages, 1, activePdf.chapterId);
        void logActivity({
          type: 'pdf',
          title: `فتح: ${activePdf.title}`,
          route: activePdf.chapterId ? `/curriculum/chapter/${activePdf.chapterId}` : '/curriculum',
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('PDF load error:', err);
        setError('تعذر عرض ملف PDF داخل المنصة. يمكنك تحميل الملف مباشرة.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (loadedDoc) {
        void loadedDoc.destroy();
      }
    };
  }, [activePdf]);

  // Escape key closes modal
  useEffect(() => {
    if (!activePdf) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePdf();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePdf, closePdf]);

  const handlePageVisible = (p: number) => {
    setCurrentPage(p);
    setPageInput(String(p));
    if (activePdf && numPages > 0) {
      void recordPdfProgress(activePdf.id, numPages, p, activePdf.chapterId);
    }
  };

  const scrollToPage = (target: number) => {
    if (!numPages) return;
    const clamped = Math.max(1, Math.min(numPages, target));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    const el = scrollContainerRef.current?.querySelector(`[data-pdf-page="${clamped}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) scrollToPage(parsed);
    else setPageInput(String(currentPage));
  };

  const handleToggleComplete = async () => {
    if (!activePdf) return;
    const next = !isCompleted;
    await recordPdfProgress(
      activePdf.id,
      numPages || activePdf.pages,
      currentPage,
      activePdf.chapterId,
      next
    );
    showToast(next ? 'تم تسجيل مراجعة الملخص ✔' : 'تم إلغاء علامة المراجعة.', next ? 'success' : 'info');
  };

  if (!activePdf) return null;

  const pageNumbers = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/85 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={activePdf.title}
      onClick={closePdf}
    >
      {/* Slim Top Toolbar (clicking toolbar does NOT close modal) */}
      <header
        onClick={(e) => e.stopPropagation()}
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5 text-slate-100"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <FileText className="h-4.5 w-4.5" />
          </div>
          <h2 className="truncate text-sm font-bold text-white">{activePdf.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Page Indicator & Direct Jump (Google Drive style, no prev/next buttons) */}
          <form
            onSubmit={handleJumpSubmit}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs"
          >
            <input
              type="number"
              min={1}
              max={numPages || activePdf.pages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => {
                const n = parseInt(pageInput, 10);
                if (!Number.isNaN(n)) scrollToPage(n);
                else setPageInput(String(currentPage));
              }}
              aria-label="رقم الصفحة"
              className="w-12 rounded-md border border-slate-600 bg-slate-900 px-1.5 py-0.5 text-center font-bold text-white focus:border-indigo-400 focus:outline-none"
            />
            <span className="text-slate-400">/ {numPages || activePdf.pages}</span>
          </form>

          {/* Zoom Controls */}
          <div className="flex items-center gap-0.5 rounded-xl border border-slate-700 bg-slate-800/90 px-1.5 py-1">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.45, +(s - 0.15).toFixed(2)))}
              className="rounded-lg p-1 text-slate-200 hover:bg-slate-700"
              aria-label="تصغير"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[2.75rem] text-center text-xs font-bold text-slate-200">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
              className="rounded-lg p-1 text-slate-200 hover:bg-slate-700"
              aria-label="تكبير"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const availW = window.innerWidth - (window.innerWidth < 640 ? 28 : 96);
                const fit = Math.min(1.25, Math.max(0.45, availW / baseDims.w));
                setScale(+fit.toFixed(2));
              }}
              className="rounded-lg p-1 text-slate-300 hover:bg-slate-700"
              title="ملاءمة العرض"
              aria-label="ملاءمة العرض"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {activePdf.kind === 'chapter-summary' && (
            <button
              type="button"
              onClick={() => void handleToggleComplete()}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                isCompleted
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted ? 'تمت المراجعة' : 'تم الانتهاء'}
            </button>
          )}

          <a
            href={activePdf.url}
            download={activePdf.downloadName}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
          >
            <Download className="h-4 w-4" />
            تحميل
          </a>

          <button
            type="button"
            onClick={closePdf}
            className="rounded-xl bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Continuous Scrollable PDF Pages Area (clicking anywhere around the pages closes the PDF) */}
      <div
        ref={scrollContainerRef}
        onClick={closePdf}
        className="flex-1 overflow-auto p-3 sm:p-6"
      >
        {loading && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-slate-300"
          >
            <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
            <p className="text-sm font-medium">جاري فتح الملف...</p>
          </div>
        )}

        {error && !loading && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-12 max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 text-center text-slate-200"
          >
            <p className="text-sm text-rose-300">{error}</p>
            <a
              href={activePdf.url}
              download={activePdf.downloadName}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-500"
            >
              <Download className="h-4 w-4" />
              تحميل الملف
            </a>
          </div>
        )}

        {!loading && !error && pdfDoc && (
          <div className="flex flex-col items-center gap-4 pb-8">
            {pageNumbers.map((pNum) => (
              <PdfPageCanvas
                key={`${activePdf.id}_${pNum}`}
                doc={pdfDoc}
                pageNumber={pNum}
                scale={scale}
                baseWidth={baseDims.w}
                baseHeight={baseDims.h}
                onVisible={handlePageVisible}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
