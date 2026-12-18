import { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { Modal } from '@/components/brand/PageShell';
import { PqrsPdfPreview } from './PqrsPdfPreview';
import { api } from '@/lib/api';

type Attachment = { id: string; name: string; mimeType: string; size: number };
type Preview = { url: string; kind: 'image' | 'pdf' | 'video' | 'text' | 'download'; text?: string };

export function PqrsAttachmentPreview({ recordId, file, onClose }: { recordId: string; file: Attachment; onClose: () => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let url = '';
    const load = async () => {
      try {
        const response = await api.get<Blob>(`/pqrs/${recordId}/attachments/${file.id}`, {
          responseType: 'blob',
          signal: controller.signal,
        });
        if (!active) return;
        const blob = new Blob([response.data], { type: file.mimeType });
        url = URL.createObjectURL(blob);
        if (file.mimeType.startsWith('image/')) {
          setPreview({ url, kind: 'image' });
        } else if (file.mimeType === 'application/pdf') {
          setPreview({ url, kind: 'pdf' });
        } else if (file.mimeType.startsWith('video/')) {
          setPreview({ url, kind: 'video' });
        } else if (file.mimeType === 'text/plain' || file.mimeType === 'text/csv') {
          const text = await blob.text();
          if (active) setPreview({ url, kind: 'text', text });
        } else if (file.name.toLowerCase().endsWith('.docx')) {
          try {
            const mammoth = await import('mammoth');
            const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
            if (active) setPreview({ url, kind: 'text', text: result.value });
          } catch {
            if (active) setPreview({ url, kind: 'download' });
          }
        } else {
          setPreview({ url, kind: 'download' });
        }
      } catch {
        if (active) setError('No se pudo cargar el archivo.');
      }
    };
    void load();
    return () => {
      active = false;
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [recordId, file.id, file.mimeType, file.name]);

  return (
    <Modal onClose={onClose} className="mx-3 max-w-5xl self-center rounded-lg sm:rounded-lg">
      <div role="dialog" aria-modal="true" aria-label={`Vista previa de ${file.name}`} className="flex min-h-0 flex-col">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <FileText className="h-5 w-5 shrink-0 text-green-700" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-gray-900">{file.name}</p><p className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p></div>
          {preview && <a href={preview.url} download={file.name} title="Descargar archivo" aria-label="Descargar archivo" className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-bold text-green-700 hover:bg-green-50"><Download className="h-4 w-4" /><span className="hidden sm:inline">Descargar</span></a>}
          <button type="button" onClick={onClose} aria-label="Cerrar vista previa" className="rounded-lg p-2 text-gray-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex min-h-[220px] min-w-0 flex-1 items-center justify-center overflow-auto bg-slate-100 p-3 sm:p-5">
          {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : !preview ? <p className="text-sm text-gray-500">Cargando archivo...</p> : preview.kind === 'image' ? (
            <img src={preview.url} alt={file.name} className="max-h-[65vh] max-w-full object-contain" />
          ) : preview.kind === 'pdf' ? (
            <PqrsPdfPreview url={preview.url} />
          ) : preview.kind === 'video' ? (
            <video src={preview.url} controls className="max-h-[65vh] max-w-full">El navegador no puede reproducir este video.</video>
          ) : preview.kind === 'text' ? (
            <pre className="max-h-[65vh] w-full overflow-auto whitespace-pre-wrap break-words rounded border border-slate-200 bg-white p-4 text-sm text-gray-800">{preview.text || 'El documento no contiene texto legible.'}</pre>
          ) : (
            <div className="text-center text-sm text-gray-600"><FileText className="mx-auto mb-2 h-8 w-8 text-gray-400" /><p>La vista previa no está disponible para este archivo.</p><a href={preview.url} download={file.name} className="mt-3 inline-block font-bold text-green-700 underline">Descargar archivo</a></div>
          )}
        </div>
      </div>
    </Modal>
  );
}