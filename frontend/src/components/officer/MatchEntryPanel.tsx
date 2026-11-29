import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiClient, type MatchOutcome, type Member } from "../../services/ApiClient";
import StandingsView from "../StandingsView";
import { Alert, Card, Field, Loading, StatusAlert, btn, displayOutcome, inputCls, labelCls, outcomeLabel } from "../ui";
import { useOfficerStatus, type OfficerSession } from "./session";

const OUTCOMES: MatchOutcome[] = ["1-0", "1/2-1/2", "0-1"];

/** FR-08 / FR-09: record a game; the backend recalculates both Elo ratings. */
export default function MatchEntryPanel({ session }: { session: OfficerSession }) {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [whiteId, setWhiteId] = useState("");
  const [blackId, setBlackId] = useState("");
  const [outcome, setOutcome] = useState<MatchOutcome | "">("");
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const { status, setStatus, report, succeed, clear } = useOfficerStatus(session);

  // Reloaded after each game so the rating shown next to each name stays current
  useEffect(() => {
    ApiClient.fetchMembers(session.token)
      .then((list) => {
        setMembers(list);
        setLoadFailed(false);
      })
      .catch((e) => {
        setMembers((prev) => prev ?? []);
        setLoadFailed(true);
        report(e);
      });
  }, [session.token, refreshKey, report]);

  const sorted = useMemo(
    () => [...(members ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    [members],
  );
  const nameOf = (id: string) => sorted.find((m) => String(m.id) === id)?.name ?? "?";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!whiteId || !blackId || !outcome) {
      setStatus({ kind: "error", msg: "Pick both players and a result." });
      return;
    }
    if (whiteId === blackId) {
      setStatus({ kind: "error", msg: "White and Black must be different players." });
      return;
    }
    setBusy(true);
    clear();
    try {
      await ApiClient.submitMatch(Number(whiteId), Number(blackId), outcome, session.token);
      succeed(`Saved: ${nameOf(whiteId)} vs ${nameOf(blackId)} (${displayOutcome(outcome)}). Ratings updated.`);
      setWhiteId("");
      setBlackId("");
      setOutcome("");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Record a game">
        {members === null ? (
          <Loading label="Loading roster…" />
        ) : loadFailed && sorted.length === 0 ? (
          <StatusAlert status={status} />
        ) : sorted.length < 2 ? (
          <Alert kind="info">At least two registered members are needed to record a game.</Alert>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <StatusAlert status={status} />
            <PlayerSelect side="white" value={whiteId} onChange={setWhiteId} members={sorted} exclude={blackId} />
            <PlayerSelect side="black" value={blackId} onChange={setBlackId} members={sorted} exclude={whiteId} />
            <fieldset>
              <legend className={labelCls}>Result</legend>
              <div className="grid grid-cols-3 gap-2">
                {OUTCOMES.map((o) => (
                  <label
                    key={o}
                    className={`cursor-pointer rounded-lg border p-2 text-center ${
                      outcome === o ? "border-brand-700 bg-brand-50 text-brand-900" : "border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="outcome"
                      value={o}
                      className="sr-only"
                      checked={outcome === o}
                      onChange={() => setOutcome(o)}
                    />
                    <span className="block font-mono font-semibold">{displayOutcome(o)}</span>
                    <span className="block text-xs text-slate-600">{outcomeLabel(o)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className={`${btn.primary} w-full`} disabled={busy}>
              {busy ? "Saving…" : "Submit result"}
            </button>
          </form>
        )}
      </Card>

      <StandingsView compact refreshKey={refreshKey} />
    </div>
  );
}

function PlayerSelect({
  side,
  value,
  onChange,
  members,
  exclude,
}: {
  side: "white" | "black";
  value: string;
  onChange: (v: string) => void;
  members: Member[];
  exclude: string;
}) {
  const id = `player-${side}`;
  const label = side === "white" ? "♔ White" : "♚ Black";
  return (
    <Field id={id} label={label}>
      <select id={id} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select a player…</option>
        {members.map((m) => (
          <option key={m.id} value={String(m.id)} disabled={String(m.id) === exclude}>
            {m.name} ({Math.round(m.current_rating)})
          </option>
        ))}
      </select>
    </Field>
  );
}
