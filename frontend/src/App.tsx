import { useEffect, useState } from "react";
import { auth } from "./api/client";
import Login from "./pages/Login";
import CadetsTab from "./pages/CadetsTab";
import EquipmentTab from "./pages/EquipmentTab";
import RiflePickupTab from "./pages/RiflePickupTab";

type SubTab = { id: string; label: string; render: () => JSX.Element };

type Section = { id: string; label: string; subtabs: SubTab[] };

// Home screen widgets, top to bottom. Sections with no subtabs yet show a
// placeholder when opened.
const SECTIONS: Section[] = [
  { id: "commander", label: "Commander", subtabs: [] },
  { id: "adjutant", label: "Adjutant", subtabs: [] },
  { id: "operations", label: "Operations Officer", subtabs: [] },
  { id: "sergeant-major", label: "Sergeant Major", subtabs: [] },
  { id: "supply", label: "Supply", subtabs: [] },
  {
    id: "armorer",
    label: "Armorer",
    subtabs: [
      { id: "cadets", label: "Cadets", render: () => <CadetsTab /> },
      { id: "equipment", label: "Equipment", render: () => <EquipmentTab /> },
      { id: "rifle-pickup", label: "Rifle Pickup", render: () => <RiflePickupTab /> },
    ],
  },
];

// Routes live in the URL hash (#/armorer/equipment) so the browser/phone back
// button returns to the home screen.
function parseHash(): { section: Section | null; subtab: SubTab | null } {
  const [sectionId, subtabId] = window.location.hash.replace(/^#\/?/, "").split("/");
  const section = SECTIONS.find((s) => s.id === sectionId) ?? null;
  const subtab = section ? section.subtabs.find((t) => t.id === subtabId) ?? section.subtabs[0] ?? null : null;
  return { section, subtab };
}

function useHashRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export default function App() {
  const [authState, setAuthState] = useState<"checking" | "authed" | "unauthed">("checking");
  const { section, subtab } = useHashRoute();

  useEffect(() => {
    auth
      .me()
      .then(() => setAuthState("authed"))
      .catch(() => setAuthState("unauthed"));
  }, []);

  if (authState === "checking") {
    return <div className="flex min-h-screen items-center justify-center text-field-400">Loading…</div>;
  }

  if (authState === "unauthed") {
    return <Login onSuccess={() => setAuthState("authed")} />;
  }

  async function handleLogout() {
    await auth.logout();
    setAuthState("unauthed");
  }

  return (
    <div className="min-h-screen">
      <header className="bg-inf-700 text-field-50">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <a href="#/" className="font-stencil text-xl leading-none tracking-wide text-field-50 sm:text-2xl">
            Infantry Battalion Catalogue
          </a>
          <button
            onClick={handleLogout}
            className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-field-200 hover:bg-inf-800 hover:text-white"
          >
            Log out
          </button>
        </div>
        {section && (
          <div className="mx-auto max-w-5xl px-4">
            <div className="flex items-center gap-2 pb-1 text-sm">
              <a href="#/" className="font-medium text-field-300 hover:text-field-50">
                ← Home
              </a>
              <span className="text-field-400">/</span>
              <span className="font-semibold text-field-50">{section.label}</span>
            </div>
            {section.subtabs.length > 0 && (
              <nav className="-mx-1 flex overflow-x-auto">
                {section.subtabs.map((t) => (
                  <a
                    key={t.id}
                    href={`#/${section.id}/${t.id}`}
                    aria-current={subtab?.id === t.id ? "page" : undefined}
                    className={`whitespace-nowrap border-b-[3px] px-3 pb-2 pt-2 text-[15px] font-semibold ${
                      subtab?.id === t.id
                        ? "border-brass-400 text-field-50"
                        : "border-transparent text-field-300 hover:text-field-50"
                    }`}
                  >
                    {t.label}
                  </a>
                ))}
              </nav>
            )}
            {section.subtabs.length === 0 && <div className="h-2" />}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {!section && <StaffBoard />}
        {section && subtab && subtab.render()}
        {section && !subtab && (
          <div className="rounded-lg border border-dashed border-field-300 px-5 py-10 text-center text-field-500">
            <p className="font-stencil text-2xl text-field-400">{section.label}</p>
            <p className="mt-2 text-sm">Nothing has been set up for this office yet.</p>
            <a href="#/" className="mt-4 inline-block text-sm font-semibold text-inf-600 hover:text-inf-800">
              Back to home
            </a>
          </div>
        )}
      </main>
    </div>
  );
}

// Home screen: one board listing every staff office, like the duty board by
// the battalion office door. Offices with tools link straight to each one.
function StaffBoard() {
  return (
    <section aria-labelledby="staff-board-heading">
      <h1 id="staff-board-heading" className="mb-3 text-sm font-semibold text-field-600">
        Battalion staff
      </h1>
      <ul className="overflow-hidden rounded-lg border border-field-300 bg-field-50">
        {SECTIONS.map((s) => {
          const ready = s.subtabs.length > 0;
          return (
            <li key={s.id} className={`border-l-4 border-t border-field-200 first:border-t-0 ${ready ? "border-l-inf-600" : "border-l-transparent"}`}>
              {ready ? (
                <div className="px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-5">
                  <a href={`#/${s.id}`} className="font-stencil text-2xl leading-tight text-field-900 hover:text-inf-700 sm:text-3xl">
                    {s.label}
                  </a>
                  <div className="mt-3 flex flex-wrap gap-2 sm:mt-0 sm:justify-end">
                    {s.subtabs.map((t) => (
                      <a
                        key={t.id}
                        href={`#/${s.id}/${t.id}`}
                        className="rounded-md border border-inf-600 bg-white px-3 py-1.5 text-sm font-semibold text-inf-700 hover:bg-inf-600 hover:text-field-50"
                      >
                        {t.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <a
                  href={`#/${s.id}`}
                  className="flex items-baseline justify-between gap-4 px-4 py-4 hover:bg-field-100 sm:px-5"
                >
                  <span className="font-stencil text-2xl leading-tight text-field-400 sm:text-3xl">{s.label}</span>
                  <span className="shrink-0 text-sm text-field-500">Not set up yet</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
