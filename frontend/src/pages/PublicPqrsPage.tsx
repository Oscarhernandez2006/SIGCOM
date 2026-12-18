import { useState, type FormEvent, type ReactNode } from 'react';
import axios from 'axios';
import { CheckCircle2, FileText, MessageSquareText, Send, UploadCloud, UserRound, X } from 'lucide-react';
import { BrandButton, BrandInput, BrandTextarea } from '@/components/brand/PageShell';
import { PQRS_ATTACHMENT_ACCEPT } from '@/lib/pqrs-files';

const TYPES = [
  ['peticion', 'Petición'],
  ['queja', 'Queja'],
  ['reclamo', 'Reclamo'],
  ['sugerencia', 'Sugerencia'],
  ['felicitacion', 'Felicitación'],
] as const;

const emptyForm = () => ({
  customerName: '',
  customerNit: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  type: 'peticion',
  productService: '',
  deliveryDate: '',
  quantity: '',
  description: '',
  requestedSolution: '',
});

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-[13px] font-bold text-gray-700">{label}{required && <span className="text-red-600"> *</span>}</span>
      {children}
    </label>
  );
}

export function PublicPqrsPage() {
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const set = <K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const addFiles = (selected: File[]) => {
    const combined = [...files, ...selected];
    if (combined.length > 5 || combined.some((file) => file.size > 10 * 1024 * 1024)) {
      setError('Puedes adjuntar hasta 5 archivos de máximo 10 MB cada uno.');
      return;
    }
    if (combined.reduce((total, file) => total + file.size, 0) > 20 * 1024 * 1024) {
      setError('Los archivos no pueden superar 20 MB en total.');
      return;
    }
    setFiles(combined);
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    if (files.length > 5 || files.some((file) => file.size > 10 * 1024 * 1024)) {
      setError('Puedes adjuntar hasta 5 archivos de máximo 10 MB cada uno.');
      return;
    }
    if (files.reduce((total, file) => total + file.size, 0) > 20 * 1024 * 1024) {
      setError('Los archivos no pueden superar 20 MB en total.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const body = new FormData();
      for (const [key, value] of Object.entries(form)) {
        if (value !== '') body.append(key, String(value));
      }
      files.forEach((file) => body.append('files', file));
      await axios.post('/api/public/pqrs', body);
      setSent(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (cause) {
      if (axios.isAxiosError(cause) && cause.response?.status === 429) {
        setError('Se han recibido muchas solicitudes. Inténtalo nuevamente en un momento.');
      } else {
        setError('No fue posible enviar tu solicitud. Revisa los datos e inténtalo nuevamente.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pqrs-page min-h-screen bg-white text-gray-900">
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:gap-4 sm:px-8">
          <img src="/logo-santacruz.png" alt="Agropecuaria Santacruz" className="h-[68px] w-[108px] shrink-0 object-contain sm:h-[88px] sm:w-[155px]" />
          <div className="min-w-0 border-l border-slate-200 py-1 pl-3 text-right sm:pl-6">
            <p className="text-sm font-extrabold text-gray-800">Servicio al cliente</p>
            <p className="mt-1 text-xs text-gray-500">Agropecuaria Santacruz</p>
          </div>
        </div>
      </header>
      <div
        className="flex min-h-[220px] items-center bg-[#126b3b] bg-cover text-white sm:min-h-[260px]"
        style={{ backgroundPosition: 'center 25%', backgroundImage: "linear-gradient(90deg, rgba(7, 68, 37, 0.93), rgba(11, 104, 51, 0.45) 45%, rgba(12, 87, 43, 0.05)), url('https://frigorificosantacruz.com/wp-content/uploads/2026/04/quieres-ser-cliente.webp')" }}
      >
        <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-12" style={{ textShadow: '0 1px 5px rgba(0, 0, 0, 0.45)' }}>
          <p className="text-xs font-bold uppercase text-green-100">Atención al cliente</p>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Peticiones, quejas y reclamos</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/85">Tu opinión nos ayuda a seguir mejorando.</p>
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
        {sent ? (
          <div className="mx-auto max-w-xl py-12 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
            <h2 className="mt-4 text-2xl font-extrabold">Solicitud enviada</h2>
            <p className="mt-2 text-sm text-gray-600">Gracias por comunicarte con Agropecuaria Santacruz.</p>
            <BrandButton className="mt-6" onClick={() => { setForm(emptyForm()); setFiles([]); setSent(false); }}>
              Enviar otra solicitud
            </BrandButton>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">Cuéntanos qué sucedió</h2>
                <p className="mt-1 text-sm text-gray-500">Estamos para escucharte.</p>
              </div>
              <p className="text-xs font-medium text-gray-500"><span className="text-red-600">*</span> Campos obligatorios</p>
            </div>
            <form onSubmit={submit} className="divide-y divide-slate-200">
              <section className="grid gap-4 py-7 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-8 lg:py-9">
                <h2 className="flex items-center gap-2 self-start text-base font-extrabold text-gray-900"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700"><UserRound className="h-[18px] w-[18px]" /></span> Datos del cliente</h2>
                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <Field label="Razón social o nombre" required><BrandInput required maxLength={200} autoComplete="organization" value={form.customerName} onChange={(event) => set('customerName', event.target.value)} /></Field>
                  <Field label="NIT o documento" required><BrandInput required maxLength={50} value={form.customerNit} onChange={(event) => set('customerNit', event.target.value)} /></Field>
                  <Field label="Nombre de contacto" required><BrandInput required maxLength={200} autoComplete="name" value={form.contactName} onChange={(event) => set('contactName', event.target.value)} /></Field>
                  <Field label="Teléfono" required><BrandInput required type="tel" maxLength={50} autoComplete="tel" value={form.contactPhone} onChange={(event) => set('contactPhone', event.target.value)} /></Field>
                  <Field label="Correo electrónico" required><BrandInput required type="email" maxLength={200} autoComplete="email" value={form.contactEmail} onChange={(event) => set('contactEmail', event.target.value)} /></Field>
                </div>
              </section>
              <section className="grid gap-4 py-7 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-8 lg:py-9">
                <h2 className="flex items-center gap-2 self-start text-base font-extrabold text-gray-900"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700"><MessageSquareText className="h-[18px] w-[18px]" /></span> Tu solicitud</h2>
                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <Field label="Tipo de solicitud" required>
                    <select value={form.type} onChange={(event) => set('type', event.target.value)} className="brand-input h-11 w-full rounded-[14px] bg-slate-100 px-3 text-sm font-medium">
                      {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </Field>
                  <Field label="Producto, referencia o servicio" required><BrandInput required maxLength={300} value={form.productService} onChange={(event) => set('productService', event.target.value)} /></Field>
                  <Field label="Fecha de entrega"><BrandInput className="min-w-0 [&>input]:min-w-0 [&>input]:max-w-full" type="date" value={form.deliveryDate} onChange={(event) => set('deliveryDate', event.target.value)} /></Field>
                  <Field label="Cantidad involucrada (KG)"><BrandInput maxLength={100} value={form.quantity} onChange={(event) => set('quantity', event.target.value)} /></Field>
                  <Field label="Descripción de la novedad" required><BrandTextarea required rows={4} maxLength={10000} value={form.description} onChange={(event) => set('description', event.target.value)} /></Field>
                  <Field label="Solución esperada" required><BrandTextarea required rows={4} maxLength={10000} value={form.requestedSolution} onChange={(event) => set('requestedSolution', event.target.value)} /></Field>
                </div>
              </section>
              <section className="grid gap-4 py-7 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-8 lg:py-9">
                <h2 className="flex items-center gap-2 self-start text-base font-extrabold text-gray-900"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700"><FileText className="h-[18px] w-[18px]" /></span> Evidencias</h2>
                <div className="min-w-0">
                  <label className="group flex cursor-pointer items-center gap-4 rounded-lg border border-dashed border-green-300 bg-[#f7fbf8] px-4 py-5 transition-colors hover:border-green-600 hover:bg-green-50 focus-within:ring-2 focus-within:ring-green-600 focus-within:ring-offset-2 sm:px-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white text-green-700 shadow-sm"><UploadCloud className="h-6 w-6" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold text-green-800 group-hover:text-green-900">Seleccionar archivos</span>
                      <span className="mt-1 block text-xs leading-5 text-gray-600">Imágenes, PDF, Office, texto o videos · Hasta 5 archivos</span>
                      <span className="block text-xs leading-5 text-gray-500">Máximo 10 MB por archivo y 20 MB en total</span>
                    </span>
                    <input type="file" multiple accept={PQRS_ATTACHMENT_ACCEPT} className="sr-only" onChange={(event) => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
                  </label>
                  {files.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs font-bold text-gray-600">Archivos adjuntos · {files.length} de 5</p>
                      <ul className="space-y-2">
                        {files.map((file, index) => (
                          <li key={`${file.name}-${index}`} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                            <FileText className="h-5 w-5 shrink-0 text-green-700" />
                            <span className="min-w-0 flex-1"><span className="block break-all font-semibold text-gray-800">{file.name}</span><span className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</span></span>
                            <button type="button" title="Quitar archivo" aria-label={`Quitar ${file.name}`} onClick={() => setFiles((previous) => previous.filter((_, fileIndex) => fileIndex !== index))} className="shrink-0 rounded p-2 text-gray-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
              <div className="flex justify-end pt-6"><BrandButton type="submit" className="w-full sm:w-auto sm:min-w-48" disabled={sending}><Send className="h-4 w-4" />{sending ? 'Enviando...' : 'Enviar solicitud'}</BrandButton></div>
            </form>
          </>
        )}
      </main>
      <footer className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-6xl px-5 py-5 text-xs font-medium text-gray-500 sm:px-8">Agropecuaria Santacruz · Servicio al cliente</div>
      </footer>
    </div>
  );
}