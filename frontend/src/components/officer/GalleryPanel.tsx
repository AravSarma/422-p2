import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ApiClient, type GalleryPhoto } from "../../services/ApiClient";
import { Card, ConfirmDelete, EmptyState, Field, Loading, StatusAlert, btn, inputCls } from "../ui";
import { useOfficerStatus, type OfficerSession } from "./session";

/** Longest side of an uploaded photo after resizing (keeps uploads small and fast on phones). */
const MAX_DIMENSION = 1920;
const JPEG_QUALITY = 0.85;
const MAX_CAPTION = 200;
const ACCEPTED = "image/jpeg,image/png,image/webp,image/gif";

/** Manage the homepage carousel: upload photos, edit captions, delete photos. */
export default function GalleryPanel({ session }: { session: OfficerSession }) {
  const [photos, setPhotos] = useState<GalleryPhoto[] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { status, setStatus, report, succeed, clear } = useOfficerStatus(session);

  const load = useCallback(() => {
    ApiClient.fetchGallery()
      .then(setPhotos)
      .catch((e) => {
        setPhotos((p) => p ?? []);
        report(e);
      });
  }, [report]);

  useEffect(load, [load]);

  // Release the preview's object URL when it changes or the panel unmounts.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function resetForm() {
    setFile(null);
    setCaption("");
    if (fileInput.current) fileInput.current.value = "";
  }

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setStatus({ kind: "error", msg: "Choose a photo to upload." });
      return;
    }
    setBusy(true);
    clear();
    try {
      const image = await prepareImage(file);
      const created = await ApiClient.uploadGalleryPhoto(image, caption.trim(), session.token);
      setPhotos((p) => [...(p ?? []), created]);
      succeed("Photo added to the homepage gallery.");
      resetForm();
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    clear();
    try {
      await ApiClient.deleteGalleryPhoto(id, session.token);
      setPhotos((p) => (p ?? []).filter((x) => x.id !== id));
      succeed("Photo deleted.");
    } catch (err) {
      report(err);
    } finally {
      setConfirmId(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Add photo" className="h-fit">
        <form onSubmit={upload} className="space-y-4" noValidate>
          <StatusAlert status={status} />
          <Field id="gal-file" label="Photo">
            <input
              id="gal-file"
              ref={fileInput}
              type="file"
              accept={ACCEPTED}
              className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1.5 text-sm text-slate-700 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-brand-700 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-800 hover:border-brand-700 hover:file:bg-brand-100 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                clear();
              }}
            />
          </Field>
          {preview && (
            <div className="overflow-hidden rounded-lg bg-brand-900">
              <img src={preview} alt="Selected photo preview" className="mx-auto max-h-64 object-contain" />
            </div>
          )}
          <Field id="gal-caption" label="Caption (optional)">
            <input
              id="gal-caption"
              className={inputCls}
              placeholder="2026 meeting in November"
              maxLength={MAX_CAPTION}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </Field>
          <p className="text-xs text-slate-600">
            Shown in a grey bar along the bottom of the photo. Leave it blank for no bar. Large photos are resized before
            uploading.
          </p>
          <div className="flex gap-2">
            <button type="submit" className={btn.primary} disabled={busy}>
              {busy ? "Uploading…" : "Add to gallery"}
            </button>
            {file && (
              <button type="button" className={btn.secondary} onClick={resetForm} disabled={busy}>
                Clear
              </button>
            )}
          </div>
        </form>
      </Card>

      <Card title={photos ? `Gallery photos (${photos.length})` : "Gallery photos"}>
        {photos === null ? (
          <Loading />
        ) : photos.length === 0 ? (
          <EmptyState>No photos yet. The homepage hides the gallery until you add one.</EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-600">Photos appear in the homepage carousel in this order.</p>
            <ul className="divide-y divide-slate-200">
              {photos.map((p, i) => (
                <PhotoRow
                  key={p.id}
                  photo={p}
                  position={i + 1}
                  session={session}
                  onSaved={(updated) => {
                    setPhotos((list) => (list ?? []).map((x) => (x.id === updated.id ? updated : x)));
                    succeed("Caption saved.");
                  }}
                  onError={report}
                  confirming={confirmId === p.id}
                  onStartDelete={() => setConfirmId(p.id)}
                  onCancelDelete={() => setConfirmId(null)}
                  onDelete={() => remove(p.id)}
                />
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}

function PhotoRow({
  photo,
  position,
  session,
  onSaved,
  onError,
  confirming,
  onStartDelete,
  onCancelDelete,
  onDelete,
}: {
  photo: GalleryPhoto;
  position: number;
  session: OfficerSession;
  onSaved: (p: GalleryPhoto) => void;
  onError: (err: unknown) => void;
  confirming: boolean;
  onStartDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [saving, setSaving] = useState(false);
  const dirty = caption.trim() !== photo.caption;
  const inputId = `gal-cap-${photo.id}`;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    setSaving(true);
    try {
      onSaved(await ApiClient.updateGalleryCaption(photo.id, caption.trim(), session.token));
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row">
      <img
        src={photo.url}
        alt={photo.caption || `Gallery photo ${position}`}
        loading="lazy"
        className="h-28 w-full shrink-0 rounded-md bg-slate-100 object-cover sm:h-20 sm:w-28"
      />
      <div className="min-w-0 flex-1 space-y-2">
        <form onSubmit={save} className="flex gap-2">
          <label htmlFor={inputId} className="sr-only">
            Caption for photo {position}
          </label>
          <input
            id={inputId}
            className={`${inputCls} py-1.5 text-sm`}
            placeholder="No caption"
            maxLength={MAX_CAPTION}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <button type="submit" className={btn.small} disabled={!dirty || saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        </form>
        <ConfirmDelete
          confirming={confirming}
          prompt="Remove this photo?"
          onStart={onStartDelete}
          onConfirm={onDelete}
          onCancel={onCancelDelete}
        />
      </div>
    </li>
  );
}

/**
 * Turns the chosen file into a base64 data URL for upload. Photos larger than
 * MAX_DIMENSION are scaled down and re-encoded as JPEG; GIFs are sent as-is so
 * animation is kept.
 */
async function prepareImage(file: File): Promise<string> {
  if (file.type === "image/gif") return readAsDataUrl(file);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Couldn't read that image. Try a JPEG or PNG photo.");
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 1_500_000 && /^image\/(jpeg|png|webp)$/.test(file.type)) {
    bitmap.close();
    return readAsDataUrl(file);
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't process this photo.");
  // White backdrop so transparent PNGs don't turn black as JPEGs.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.readAsDataURL(file);
  });
}
