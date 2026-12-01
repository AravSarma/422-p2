import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiClient, ApiError, type Announcement, type ChessEvent } from "../services/ApiClient";
import { CLUB_TAGLINE, EVENT_GRACE_MS, FEATURES, SOCIAL_LINKS, UO_EMAIL_PATTERN } from "../config";
import {
  Card,
  EmptyState,
  ErrorWithRetry,
  Loading,
  StatusAlert,
  btn,
  errorMessage,
  formatEventDate,
  formatShortDate,
  inputCls,
  isPast,
  newestFirst,
  oldestFirst,
  type Status,
} from "./ui";
import PhotoCarousel from "./PhotoCarousel";

/**
 * Public landing page (FR-01, FR-02, FR-03). No login required.
 * Loads events + announcements in parallel on mount.
 */
export default function PublicHubView({ onRegister }: { onRegister: () => void }) {
  const [events, setEvents] = useState<ChessEvent[] | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await ApiClient.fetchPublicHubData();
      setEvents(data.events);
      setAnnouncements(data.announcements);
    } catch (e) {
      setError(errorMessage(e, "Could not load club info."));
      setEvents((prev) => prev ?? []);
      setAnnouncements((prev) => prev ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // FR-01: only upcoming events (plus ones in progress), soonest first
  const upcoming = useMemo(
    () => (events ?? []).filter((e) => !isPast(e.date_time, EVENT_GRACE_MS)).sort(oldestFirst("date_time")),
    [events],
  );
  const next = upcoming[0];

  // FR-03: newest first
  const sortedAnnouncements = useMemo(
    () => [...(announcements ?? [])].sort(newestFirst("created_at")),
    [announcements],
  );

  return (
    <div className="space-y-6">
      {error && <ErrorWithRetry message={error} onRetry={load} />}

      {/* Hero: the one thing a flyer-scanner needs — when & where */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-800 to-brand-900 p-5 text-white shadow sm:p-8">
        <p className="text-sm font-medium text-brand-100">{CLUB_TAGLINE}</p>
        {events === null ? (
          <p className="mt-4 text-brand-100" role="status">
            Loading next meeting…
          </p>
        ) : next ? (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">Next meeting</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{next.title}</h1>
            <dl className="mt-3 grid gap-1 text-base sm:flex sm:gap-6">
              <div className="flex gap-2">
                <dt className="sr-only">When</dt>
                <dd>
                  <span aria-hidden="true">🕕 </span>
                  {formatEventDate(next.date_time)}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="sr-only">Where</dt>
                <dd>
                  <span aria-hidden="true">📍 </span>
                  {next.location}
                </dd>
              </div>
            </dl>
            {next.description && <p className="mt-3 max-w-prose text-brand-50">{next.description}</p>}
          </div>
        ) : (
          <h1 className="mt-4 text-2xl font-bold">No meetings scheduled yet — check back soon!</h1>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={onRegister} className={btn.onDark}>
            Register — it's free
          </button>
          <a href="#/standings" className={btn.onDarkOutline}>
            View standings
          </a>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <PhotoCarousel />

          <Card title="Upcoming events">
            {events === null ? (
              <Loading />
            ) : upcoming.length === 0 ? (
              <EmptyState>No upcoming events posted.</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-200">
                {upcoming.map((ev) => (
                  <EventRow key={ev.id} event={ev} />
                ))}
              </ul>
            )}
          </Card>

          <Card title="Announcements">
            {announcements === null ? (
              <Loading />
            ) : sortedAnnouncements.length === 0 ? (
              <EmptyState>No announcements right now.</EmptyState>
            ) : (
              <ul className="space-y-4">
                {sortedAnnouncements.map((a) => (
                  <li key={a.id} className="border-l-4 border-brand-600 pl-3">
                    <h3 className="font-semibold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-600">{formatShortDate(a.created_at)}</p>
                    <p className="mt-1 whitespace-pre-line break-words text-slate-800">{a.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card title="Find us online" className="h-fit">
          <ul className="space-y-2">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg border border-slate-200 p-3 hover:border-brand-700 hover:bg-brand-50"
                >
                  <span className="font-semibold text-brand-800">
                    {s.label} <span aria-hidden="true">↗</span>
                    <span className="sr-only">(opens in a new tab)</span>
                  </span>
                  <span className="block text-sm text-slate-600">{s.description}</span>
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/** One event, with an inline RSVP form when FEATURES.rsvp is on (FR-14). */
function EventRow({ event }: { event: ChessEvent }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900">{event.title}</h3>
          <p className="text-sm text-slate-700">
            {formatEventDate(event.date_time)} · {event.location}
          </p>
          {event.description && <p className="mt-1 break-words text-sm text-slate-600">{event.description}</p>}
        </div>
      </div>
      {FEATURES.rsvp && <RsvpControl event={event} />}
    </li>
  );
}

function RsvpControl({ event }: { event: ChessEvent }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>(null);
  const [count, setCount] = useState(event.rsvp_count);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!UO_EMAIL_PATTERN.test(email.trim())) {
      setStatus({ kind: "error", msg: "Enter the @uoregon.edu email you registered with." });
      return;
    }
    setBusy(true);
    try {
      const res = await ApiClient.rsvpToEvent(event.id, email.trim().toLowerCase());
      setCount((c) => res?.rsvp_count ?? (c ?? 0) + 1);
      setStatus({ kind: "success", msg: "You're on the list — see you there!" });
      setOpen(false);
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status === 404
          ? "We couldn't find that email. Register first, then RSVP."
          : err instanceof ApiError && err.status === 409
            ? "You've already RSVP'd to this event."
            : errorMessage(err, "RSVP failed.");
      setStatus({ kind: "error", msg });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 space-y-2">
      <div className="flex items-center gap-2">
        {typeof count === "number" && <span className="text-xs text-slate-600">{count} going</span>}
        {!open && (
          <button type="button" className={btn.small} onClick={() => setOpen(true)}>
            RSVP
          </button>
        )}
      </div>
      {open && (
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row" noValidate>
          <label htmlFor={`rsvp-${event.id}`} className="sr-only">
            Your UO email
          </label>
          <input
            id={`rsvp-${event.id}`}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@uoregon.edu"
            className={inputCls}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
          <div className="flex gap-2">
            <button type="submit" className={btn.primary} disabled={busy}>
              {busy ? "Sending…" : "Confirm"}
            </button>
            <button type="button" className={btn.secondary} onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <StatusAlert status={status} />
    </div>
  );
}
