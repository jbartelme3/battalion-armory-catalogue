import { useEffect, useRef, useState } from "react";
import { ApiError, cadetsApi, equipmentApi, riflePickupApi, type PickupResult } from "../api/client";
import type { Cadet, EquipmentItem, HistoryEntry } from "../types";
import { formatPosition, parseSqliteUtc } from "../types";

// A scan result. Issues and returns carry the rifle tag, which the readout
// shows large; everything else is a plain message.
type Banner = { kind: "success" | "error" | "warning"; message: string; tag?: string; id: number };

const BANNER_STYLES: Record<Banner["kind"], string> = {
  success: "border-l-green-600 text-field-900",
  error: "border-l-red-600 text-red-800",
  warning: "border-l-brass-500 text-field-900",
};

let bannerSeq = 0;
function makeBanner(kind: Banner["kind"], message: string, tag?: string): Banner {
  bannerSeq += 1;
  return { kind, message, tag, id: bannerSeq };
}

function formatTime(sqliteUtc: string): string {
  return parseSqliteUtc(sqliteUtc).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function RiflePickupTab() {
  const [scanValue, setScanValue] = useState("");
  const [scanning, setScanning] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [unmatchedScanId, setUnmatchedScanId] = useState<string | null>(null);
  const [resolveSearch, setResolveSearch] = useState("");

  const [cadets, setCadets] = useState<Cadet[]>([]);
  const [availableCount, setAvailableCount] = useState<number | null>(null);
  const [activity, setActivity] = useState<HistoryEntry[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const [busyCadetId, setBusyCadetId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const scanInputRef = useRef<HTMLInputElement>(null);

  async function loadCadets() {
    setCadets(await cadetsApi.list());
  }

  async function loadActivity() {
    setLoadingActivity(true);
    try {
      setActivity(await riflePickupApi.activity());
    } finally {
      setLoadingActivity(false);
    }
  }

  async function loadAvailableCount() {
    const items: EquipmentItem[] = await equipmentApi.list("infantry_rifle");
    setAvailableCount(items.filter((i) => !i.owner_cadet_id && i.condition !== "red").length);
  }

  function refreshAll() {
    loadCadets();
    loadActivity();
    loadAvailableCount();
  }

  useEffect(() => {
    refreshAll();
    scanInputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function focusScan() {
    scanInputRef.current?.focus();
  }

  function handleResult(result: PickupResult) {
    switch (result.status) {
      case "checked_out":
        setBanner(makeBanner("success", `Issued to ${result.cadet.first_name} ${result.cadet.last_name}`, result.item.tag));
        setUnmatchedScanId(null);
        break;
      case "checked_in":
        setBanner(makeBanner("success", `Returned by ${result.cadet.first_name} ${result.cadet.last_name}`, result.item.tag));
        setUnmatchedScanId(null);
        break;
      case "ineligible":
        setBanner(makeBanner("error", result.reason));
        setUnmatchedScanId(null);
        break;
      case "none_available":
        setBanner(
          makeBanner(
            "warning",
            `No Green/Yellow Company ${result.cadet.company} Infantry Rifles left to issue ${result.cadet.first_name} ${result.cadet.last_name}.`,
          ),
        );
        setUnmatchedScanId(null);
        break;
      case "not_found":
        setBanner(makeBanner("error", "Cadet not found."));
        setUnmatchedScanId(null);
        break;
      case "unmatched":
        setBanner(makeBanner("warning", `No cadet is linked to scan “${result.scanned_id}” yet. Find them below to link it.`));
        setUnmatchedScanId(result.scanned_id);
        break;
    }
    refreshAll();
  }

  async function performScan(rawValue: string) {
    const value = rawValue.trim();
    setScanValue("");
    if (!value) return;
    setScanning(true);
    try {
      const result = await riflePickupApi.scan(value);
      handleResult(result);
    } catch (err) {
      setBanner(makeBanner("error", err instanceof ApiError ? err.message : "Scan failed. Scan the card again."));
    } finally {
      setScanning(false);
      focusScan();
    }
  }

  async function submitScan(e: React.FormEvent) {
    e.preventDefault();
    await performScan(scanValue);
  }

  // IDs are 6 digits; auto-submit as soon as the 6th digit lands so the
  // cadet never has to press Enter after a scan (or a manually typed ID).
  useEffect(() => {
    if (!scanning && scanValue.trim().length === 6) {
      performScan(scanValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanValue, scanning]);

  async function resolveUnmatched(cadetId: number) {
    if (!unmatchedScanId) return;
    setBusyCadetId(cadetId);
    try {
      const result = await riflePickupApi.link(cadetId, unmatchedScanId);
      handleResult(result);
    } catch (err) {
      setBanner(makeBanner("error", err instanceof ApiError ? err.message : "Couldn't link the scan. Try again."));
    } finally {
      setBusyCadetId(null);
      focusScan();
    }
  }

  async function deleteActivityEntry(id: number) {
    setConfirmDeleteId(null);
    setDeletingId(id);
    try {
      await riflePickupApi.deleteActivity(id);
      await loadActivity();
    } catch (err) {
      setBanner(makeBanner("error", err instanceof ApiError ? err.message : "Couldn't delete the entry. Try again."));
    } finally {
      setDeletingId(null);
      focusScan();
    }
  }

  const resolveMatches = cadets.filter((c) =>
    `${c.first_name} ${c.last_name}`.toLowerCase().includes(resolveSearch.trim().toLowerCase()),
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-xl font-bold text-field-900">Rifle Pickup</h2>
        {availableCount !== null && (
          <span className="text-sm text-field-600">
            <span className="tabular font-bold text-field-900">{availableCount}</span> Infantry Rifle
            {availableCount === 1 ? "" : "s"} ready to issue
          </span>
        )}
      </div>

      <div className="rounded-lg bg-inf-800 p-4 sm:p-5">
        <form onSubmit={submitScan}>
          <label htmlFor="scan-id" className="block text-sm font-semibold text-field-200">
            Scan ID card
          </label>
          <input
            id="scan-id"
            ref={scanInputRef}
            inputMode="numeric"
            autoComplete="off"
            value={scanValue}
            onChange={(e) => setScanValue(e.target.value)}
            onKeyDown={(e) => {
              // Belt-and-suspenders alongside the form's own onSubmit: most HID
              // barcode scanners send a real Enter keystroke after the payload,
              // which should trigger implicit form submission on its own, but
              // browsers/scanner configs vary enough that we submit explicitly too.
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            onBlur={focusScan}
            disabled={scanning}
            autoFocus
            placeholder="Waiting for scan…"
            className="tabular mt-1.5 w-full rounded-md border-2 border-inf-900 px-3 py-3 text-2xl font-semibold tracking-[0.2em] placeholder:text-lg placeholder:font-normal placeholder:tracking-normal disabled:opacity-70"
          />
        </form>

        {banner && (
          <div
            key={banner.id}
            role="status"
            className={`stamp-in mt-3 rounded-md border-l-8 bg-field-50 px-4 py-3 ${BANNER_STYLES[banner.kind]}`}
          >
            {banner.tag ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span className="tabular font-stencil text-5xl leading-none text-field-900 sm:text-6xl">{banner.tag}</span>
                <span className="text-lg font-semibold">{banner.message}</span>
              </div>
            ) : (
              <p className="text-base font-semibold">{banner.message}</p>
            )}
          </div>
        )}

        {unmatchedScanId && (
          <div className="mt-3 rounded-md bg-field-50 p-3">
            <p className="text-sm font-semibold text-field-800">Link scan “{unmatchedScanId}” to a cadet</p>
            <input
              value={resolveSearch}
              onChange={(e) => setResolveSearch(e.target.value)}
              placeholder="Search cadets by name…"
              className="mt-2 w-full rounded-md border border-field-300 px-2.5 py-1.5 text-sm"
            />
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
              {resolveMatches.length === 0 && <p className="text-xs text-field-400">No matching cadets.</p>}
              {resolveMatches.map((c) => (
                <button
                  key={c.id}
                  disabled={busyCadetId !== null}
                  onClick={() => resolveUnmatched(c.id)}
                  className="flex w-full items-center justify-between rounded-md border border-field-200 bg-white px-2.5 py-1.5 text-left text-sm hover:bg-field-50 disabled:opacity-50"
                >
                  <span>
                    {c.first_name} {c.last_name}
                  </span>
                  <span className="text-xs text-field-500">
                    Co. {c.company} · {formatPosition(c.position)}
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setUnmatchedScanId(null);
                focusScan();
              }}
              className="mt-2 text-xs font-medium text-field-500 hover:text-field-800"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="mt-4">
        <h3 className="mb-2 text-sm font-semibold text-field-600">Activity</h3>
        <div className="overflow-x-auto rounded-lg border border-field-300 bg-white">
          {loadingActivity && <p className="px-4 py-3 text-sm text-field-400">Loading…</p>}
          {!loadingActivity && activity.length === 0 && <p className="px-4 py-3 text-sm text-field-400">No activity yet today.</p>}
          {!loadingActivity && activity.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-field-200 text-left text-xs font-semibold text-field-500">
                  <th className="px-4 py-2">Cadet</th>
                  <th className="px-4 py-2">Rifle</th>
                  <th className="px-4 py-2">Checked out</th>
                  <th className="px-4 py-2">Checked in</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {activity.map((row) => (
                  <tr key={row.id} className="border-b border-field-100 last:border-b-0">
                    <td className="px-4 py-2 text-field-800">
                      {row.cadet_name} <span className="text-xs text-field-400">(Co. {row.cadet_company})</span>
                    </td>
                    <td className="tabular px-4 py-2 font-semibold text-field-800">{row.equipment_tag}</td>
                    <td className="tabular whitespace-nowrap px-4 py-2 text-field-600">{formatTime(row.checked_out_at)}</td>
                    <td className="tabular whitespace-nowrap px-4 py-2 text-field-600">
                      {row.checked_in_at ? formatTime(row.checked_in_at) : <span className="text-field-400">still out</span>}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {confirmDeleteId === row.id ? (
                        <span className="inline-flex items-center gap-2 text-xs font-medium">
                          <span className="text-field-500">Delete?</span>
                          <button
                            disabled={deletingId !== null}
                            onClick={() => deleteActivityEntry(row.id)}
                            className="text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            {deletingId === row.id ? "Deleting…" : "Yes"}
                          </button>
                          <button
                            disabled={deletingId !== null}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-field-500 hover:text-field-800 disabled:opacity-50"
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <button
                          disabled={deletingId !== null}
                          onClick={() => setConfirmDeleteId(row.id)}
                          title="Removes this row from the log only; does not check the rifle in."
                          className="text-xs font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
