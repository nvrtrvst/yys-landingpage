"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Unit } from "./UnitsManager";

type Work = {
  id: number; unit_id: number; title: string; description: string | null; category: string | null;
  author_name: string | null; class_name: string | null; file_url: string;
  media_type: "image" | "pdf"; cover_url: string | null; status: "draft" | "published";
};
type Form = Omit<Work, "id"> & { id?: number };

function emptyForm(unitId: number): Form {
  return { unit_id: unitId, title: "", description: "", category: "", author_name: "", class_name: "", file_url: "", media_type: "image", cover_url: null, status: "draft" };
}

export function UnitWorksTab({ units, userRole }: { units: Unit[]; userRole?: string }) {
  const [unitId, setUnitId] = useState(units[0]?.id || 0);
  const [works, setWorks] = useState<Work[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const unit = units.find((item) => item.id === unitId);

  const loadWorks = useCallback(async () => {
    if (!unitId) return;
    try {
      const res = await fetch(`/api/admin/student-works?unit_id=${unitId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Karya gagal dimuat.");
      setWorks(data);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Karya gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [unitId]);

  useEffect(() => {
    let cancelled = false;
    if (!unitId) return;
    void fetch(`/api/admin/student-works?unit_id=${unitId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Karya gagal dimuat.");
        if (!cancelled) setWorks(data);
      })
      .catch((error: unknown) => { if (!cancelled) toast.error(error instanceof Error ? error.message : "Karya gagal dimuat."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [unitId]);

  async function upload(file: File, field: "file_url" | "cover_url") {
    if (field === "file_url" && !/^(image\/(png|jpeg|webp)|application\/pdf)$/.test(file.type)) {
      toast.error("Pilih PNG, JPG/JPEG, WebP, atau PDF."); return;
    }
    if (field === "cover_url" && !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      toast.error("Sampul harus berupa gambar PNG, JPG/JPEG, atau WebP."); return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unggah gagal.");
      setForm((current) => current ? field === "file_url"
        ? { ...current, file_url: data.url, media_type: file.type === "application/pdf" ? "pdf" : "image", cover_url: null }
        : { ...current, cover_url: data.url } : current);
      toast.success("File berhasil diunggah.");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unggah gagal.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form?.file_url) { toast.error("Unggah file karya terlebih dahulu."); return; }
    setSaving(true);
    try {
      const res = await fetch(form.id ? `/api/admin/student-works/${form.id}` : "/api/admin/student-works", {
        method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Karya gagal disimpan.");
      toast.success("Karya berhasil disimpan.");
      setForm(null);
      await loadWorks();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Karya gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(work: Work) {
    if (!confirm(`Hapus karya “${work.title}”?`)) return;
    try {
      const res = await fetch(`/api/admin/student-works/${work.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Karya gagal dihapus.");
      toast.success("Karya dihapus.");
      await loadWorks();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Karya gagal dihapus.");
    }
  }

  if (!units.length) return <p className="text-slate-600">Buat unit sekolah terlebih dahulu.</p>;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <label htmlFor="works-unit" className="mb-1 block text-sm font-medium">Unit sekolah</label>
        <select id="works-unit" value={unitId} disabled={userRole === "admin_unit"} onChange={(event) => { setUnitId(Number(event.target.value)); setForm(null); setWorks([]); setLoading(true); }} className="min-h-11 rounded-lg border border-slate-300 px-3">
          {units.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <button type="button" onClick={() => setForm(emptyForm(unitId))} className="min-h-11 rounded-lg bg-primary-700 px-4 text-white font-semibold">Tambah karya</button>
    </div>
    <p className="text-sm text-slate-600">Karya hanya tampil di halaman unit yang dipilih setelah statusnya diterbitkan. Cantumkan nama siswa hanya jika sudah diizinkan untuk ditampilkan.</p>
    {form ? <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
      <h3 className="text-lg font-bold">{form.id ? "Edit karya" : "Tambah karya"} · {unit?.name}</h3>
      <div><label htmlFor="work-title" className="mb-1 block text-sm font-medium">Judul karya *</label><input id="work-title" required minLength={3} maxLength={255} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="min-h-11 w-full rounded-lg border border-slate-300 px-3" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="work-category" className="mb-1 block text-sm font-medium">Kategori</label><input id="work-category" maxLength={100} value={form.category || ""} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Contoh: Lukisan, Puisi" className="min-h-11 w-full rounded-lg border border-slate-300 px-3" /></div>
        <div><label htmlFor="work-class" className="mb-1 block text-sm font-medium">Kelas atau kelompok</label><input id="work-class" maxLength={100} value={form.class_name || ""} onChange={(e) => setForm({ ...form, class_name: e.target.value })} className="min-h-11 w-full rounded-lg border border-slate-300 px-3" /></div>
      </div>
      <div><label htmlFor="work-author" className="mb-1 block text-sm font-medium">Nama pembuat (opsional)</label><input id="work-author" maxLength={120} value={form.author_name || ""} onChange={(e) => setForm({ ...form, author_name: e.target.value })} className="min-h-11 w-full rounded-lg border border-slate-300 px-3" /></div>
      <div><label htmlFor="work-description" className="mb-1 block text-sm font-medium">Cerita di balik karya</label><textarea id="work-description" rows={4} maxLength={5000} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-300 p-3" /></div>
      <div><label htmlFor="work-file" className="mb-1 block text-sm font-medium">File karya * (PNG, JPG/JPEG, WebP, PDF)</label><input id="work-file" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file, "file_url"); }} className="block w-full rounded-lg border border-slate-300 bg-white p-2" />{form.file_url ? <span className="mt-1 block break-all text-sm text-slate-600">Terunggah: {form.file_url}</span> : null}</div>
      {form.media_type === "pdf" ? <div><label htmlFor="work-cover" className="mb-1 block text-sm font-medium">Sampul PDF (opsional)</label><input id="work-cover" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file, "cover_url"); }} className="block w-full rounded-lg border border-slate-300 bg-white p-2" />{form.cover_url ? <span className="mt-1 block break-all text-sm text-slate-600">Sampul: {form.cover_url}</span> : null}</div> : null}
      <div><label htmlFor="work-status" className="mb-1 block text-sm font-medium">Status</label><select id="work-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Form["status"] })} className="min-h-11 rounded-lg border border-slate-300 px-3"><option value="draft">Draf</option><option value="published">Terbit</option></select></div>
      <div className="flex flex-wrap gap-3"><button type="submit" disabled={saving || uploading} className="min-h-11 rounded-lg bg-primary-700 px-5 font-semibold text-white disabled:opacity-50">{saving ? "Menyimpan..." : "Simpan karya"}</button><button type="button" onClick={() => setForm(null)} className="min-h-11 rounded-lg border border-slate-300 px-5">Batal</button></div>
    </form> : null}
    <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-bold">Karya {unit?.name}</h3>{unit?.slug ? <Link href={`/${unit.slug}/karya`} target="_blank" className="text-sm font-semibold text-primary-700 underline">Lihat pameran</Link> : null}</div>
    {loading ? <p className="text-slate-600">Memuat karya...</p> : works.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{works.map((work) => <article key={work.id} className="rounded-xl border border-slate-200 p-4">
      {work.media_type === "image" || work.cover_url ? <img src={work.cover_url || work.file_url} alt="" className="mb-3 h-36 w-full rounded-lg bg-slate-100 object-contain" /> : <div className="mb-3 flex h-36 items-center justify-center rounded-lg bg-slate-100 text-lg font-bold text-slate-500">PDF</div>}
      <div className="font-semibold">{work.title}</div><div className="mt-1 text-sm text-slate-500">{work.status === "published" ? "Terbit" : "Draf"}{work.category ? ` · ${work.category}` : ""}</div>
      <div className="mt-3 flex gap-3"><button type="button" onClick={() => setForm({ ...work, unit_id: unitId })} className="min-h-11 text-sm font-semibold text-primary-700">Edit</button><button type="button" onClick={() => void remove(work)} className="min-h-11 text-sm font-semibold text-rose-700">Hapus</button></div>
    </article>)}</div> : <p className="rounded-xl border border-dashed border-slate-300 p-6 text-slate-600">Belum ada karya pada unit ini.</p>}
  </div>;
}
