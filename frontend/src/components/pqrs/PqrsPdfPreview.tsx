import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

export function PqrsPdfPreview({ url }: { url: string }) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let active = true;
    let task: PDFDocumentLoadingTask | null = null;
    const load = async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        if (!active) return;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        task = pdfjs.getDocument({ url, enableXfa: false });
        const result = await task.promise;
        if (active) setDocument(result);
      } catch {
        if (active) setError('No se pudo mostrar el PDF. Puedes descargarlo.');
      }
    };
    void load();
    return () => {
      active = false;
      if (task) void task.destroy();
    };
  }, [url]);

  useEffect(() => {
    if (!document) return;
    let active = true;
    let task: RenderTask | null = null;
    const render = async () => {
      try {
        const pdfPage = await document.getPage(page);
        const canvas = canvasRef.current;
        if (!active || !canvas) return;
        const viewport = pdfPage.getViewport({ scale: 1.5 });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        task = pdfPage.render({ canvas, viewport });
        await task.promise;
      } catch {
        if (active) setError('No se pudo mostrar esta página. Puedes descargar el PDF.');
      }
    };
    void render();
    return () => {
      active = false;
      task?.cancel();
    };
  }, [document, page]);

  return (
    <div className="w-full min-w-0">
      {error ? <p role="alert" className="py-10 text-center text-sm text-red-700">{error}</p> : (
        <>
          {document ? (
            <div className="mb-3 flex items-center justify-center gap-3 text-sm font-semibold text-gray-700">
              <button type="button" title="Página anterior" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg p-2 hover:bg-white disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
              <span>Página {page} de {document.numPages}</span>
              <button type="button" title="Página siguiente" aria-label="Página siguiente" disabled={page >= document.numPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg p-2 hover:bg-white disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
            </div>
          ) : <p className="py-3 text-center text-sm text-gray-500">Cargando PDF...</p>}
          <div className="max-h-[55vh] overflow-auto"><canvas key={page} ref={canvasRef} className="mx-auto block h-auto max-w-full bg-white shadow-sm" /></div>
        </>
      )}
    </div>
  );
}