import { useCallback, useState } from "react";
import type { Status } from "../ui";

export interface OfficerSession {
  token: string;
  /**
   * Converts an error into a user-facing message. On 401 it also logs the
   * officer out and returns "" (the login screen shows its own notice).
   */
  handleError: (err: unknown) => string;
}

/**
 * Status banner state shared by every officer panel.
 * `report(err)` routes errors through the session so a 401 logs out cleanly.
 */
export function useOfficerStatus(session: OfficerSession) {
  const [status, setStatus] = useState<Status>(null);
  const { handleError } = session;
  const report = useCallback(
    (err: unknown) => {
      const msg = handleError(err);
      if (msg) setStatus({ kind: "error", msg });
    },
    [handleError],
  );
  const succeed = useCallback((msg: string) => setStatus({ kind: "success", msg }), []);
  const clear = useCallback(() => setStatus(null), []);
  return { status, setStatus, report, succeed, clear };
}
