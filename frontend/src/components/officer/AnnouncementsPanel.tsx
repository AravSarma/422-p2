import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiClient, type Announcement, type AnnouncementInput } from "../../services/ApiClient";
import {
  Card,
  ConfirmDelete,
  EmptyState,
  Field,
  Loading,
  StatusAlert,
  btn,
  formatShortDate,
  inputCls,
  newestFirst,
} from "../ui";
import { useOfficerStatus, type OfficerSession } from "./session";

const BLANK: AnnouncementInput = { title: "", body: "" };

/** FR-07: create / edit / delete announcements (shown newest-first publicly). */
export default function AnnouncementsPanel({ session }: { session: OfficerSession }) {
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<AnnouncementInput>(BLANK);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const { status, setStatus, report, succeed, clear } = useOfficerStatus(session);

  const load = useCallback(() => {
    ApiClient.fetchAnnouncements()
      .then((list) => setItems([...list].sort(newestFirst("created_at"))))
      .catch((e) => {
        setItems((p) => p ?? []);
        report(e);
      });
  }, [report]);

  useEffect(load, [load]);

  function startEdit(a: Announcement) {
    setEditing(a);
    setForm({ title: a.title, body: a.body });
    clear();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditing(null);
    setForm(BLANK);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) {
      setStatus({ kind: "error", msg: "Title and message are both required." });
      return;
    }
    const payload = { title: form.title.trim(), body: form.body.trim() };
    setBusy(true);
    clear();
    try {
      if (editing) await ApiClient.updateAnnouncement(editing.id, payload, session.token);
      else await ApiClient.createAnnouncement(payload, session.token);
      succeed(editing ? "Announcement updated." : "Announcement posted.");
      reset();
      load();
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    clear();
    try {
      await ApiClient.deleteAnnouncement(id, session.token);
      setItems((p) => (p ?? []).filter((x) => x.id !== id));
      if (editing?.id === id) reset();
      succeed("Announcement deleted.");
    } catch (err) {
      report(err);
    } finally {
      setConfirmId(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={editing ? "Edit announcement" : "New announcement"}>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <StatusAlert status={status} />
          <Field id="an-title" label="Title">
            <input
              id="an-title"
              className={inputCls}
              placeholder="Room Update: Next Thursday in EMU 119"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </Field>
          <Field id="an-body" label="Message">
            <textarea
              id="an-body"
              rows={5}
              className={inputCls}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
            />
          </Field>
          <div className="flex gap-2">
            <button type="submit" className={btn.primary} disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Post announcement"}
            </button>
            {editing && (
              <button type="button" className={btn.secondary} onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </Card>

      <Card title="Posted announcements">
        {items === null ? (
          <Loading />
        ) : items.length === 0 ? (
          <EmptyState>Nothing posted yet.</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-200">
            {items.map((a) => (
              <li key={a.id} className="py-3">
                <p className="font-medium text-slate-900">{a.title}</p>
                <p className="text-xs text-slate-600">{formatShortDate(a.created_at)}</p>
                <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-sm text-slate-700">{a.body}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btn.small} onClick={() => startEdit(a)}>
                    Edit
                  </button>
                  <ConfirmDelete
                    confirming={confirmId === a.id}
                    onStart={() => setConfirmId(a.id)}
                    onConfirm={() => remove(a.id)}
                    onCancel={() => setConfirmId(null)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
