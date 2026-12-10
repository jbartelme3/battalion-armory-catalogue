import { Suspense, lazy, useEffect, useState } from "react";
import { auth } from "./api/client";
import Login from "./pages/Login";
import PageErrorBoundary from "./components/PageErrorBoundary";
import HomeNotices from "./components/HomeNotices";

// Each page loads on first visit, so the home screen doesn't download every
// section's code up front.
const CadetsTab = lazy(() => import("./pages/CadetsTab"));
const EquipmentTab = lazy(() => import("./pages/EquipmentTab"));
const RiflePickupTab = lazy(() => import("./pages/RiflePickupTab"));
const BannerWeekTab = lazy(() => import("./pages/BannerWeekTab"));
const BannerSeasonTab = lazy(() => import("./pages/BannerSeasonTab"));
const BannerTrendsTab = lazy(() => import("./pages/BannerTrendsTab"));
const CommanderTab = lazy(() => import("./pages/CommanderTab"));
const NcsTab = lazy(() => import("./pages/NcsTab"));
const StaffRecordsBoard = lazy(() => import("./components/staff/StaffRecordsBoard"));

type SubTab = { id: string; label: string; render: () => JSX.Element };

type Section = { id: string; label: string; blurb: string; subtabs: SubTab[] };

const records = (kind: string) => () => <StaffRecordsBoard kindKey={kind} />;

// Home screen widgets, top to bottom. Duties behind each section come from
// CMA 3-1 (Billet Descriptions) and Eagles & Wings.
const SECTIONS: Section[] = [
  {
    id: "commander",
    label: "Commander",
    blurb: "Battalion overview · P.I./G.I. inspections",
    subtabs: [
      { id: "overview", label: "Overview", render: () => <CommanderTab /> },
      { id: "inspections", label: "Inspections", render: records("inspections") },
    ],
  },
  {
    id: "adjutant",
    label: "Adjutant",
    blurb: "Orders & notices · Morale reports · New Cadet System",
    subtabs: [
      { id: "orders", label: "Orders & Notices", render: records("orders") },
      { id: "morale", label: "Morale", render: records("morale") },
      { id: "ncs", label: "New Cadets", render: () => <NcsTab /> },
    ],
  },
  {
    id: "operations",
    label: "Operations Officer",
    blurb: "Training schedule and evaluations",
    subtabs: [{ id: "training", label: "Training", render: records("training") }],
  },
  {
    id: "sergeant-major",
    label: "Sergeant Major",
    blurb: "Battalion Banner · Season · Trends · 1SG reports",
    subtabs: [
      { id: "banner", label: "Banner", render: () => <BannerWeekTab /> },
      { id: "season", label: "Season", render: () => <BannerSeasonTab /> },
      { id: "trends", label: "Trends", render: () => <BannerTrendsTab /> },
      { id: "1sg-reports", label: "1SG Reports", render: records("first_sgt_reports") },
    ],
  },
  {
    id: "supply",
    label: "Supply",
    blurb: "Laundry pickup · Work orders · Police areas",
    subtabs: [
      { id: "laundry", label: "Laundry", render: records("laundry") },
      { id: "work-orders", label: "Work Orders", render: records("work_orders") },
      { id: "police-areas", label: "Police Areas", render: records("police_areas") },
    ],
  },
  {
    id: "armorer",
    label: "Armorer",
    blurb: "Cadets · Equipment · Rifle Pickup",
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
      <header className="bg-inf-700 text-field-50 print:bg-white print:text-field-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <a href="#/" className="font-stencil text-xl leading-none tracking-wide text-field-50 print:text-field-900 sm:text-2xl">
            Infantry Battalion Catalogue
          </a>
          <button
            onClick={handleLogout}
            className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-field-200 hover:bg-inf-800 hover:text-white print:hidden"
          >
            Log out
          </button>
        </div>
        {section && (
          <div className="mx-auto max-w-5xl px-4">
            <div className="flex items-center gap-2 pb-1 text-sm print:hidden">
              <a href="#/" className="font-medium text-field-300 hover:text-field-50">
                ← Home
              </a>
              <span className="text-field-400">/</span>
              <span className="font-semibold text-field-50">{section.label}</span>
            </div>
            {section.subtabs.length > 0 && (
              <nav className="-mx-1 flex overflow-x-auto print:hidden">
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
        {!section && (
          <div className="flex flex-col gap-4">
            <HomeNotices />
            <StaffBoard />
          </div>
        )}
        {section && subtab && (
          // key remounts the page (and resets any error) when switching subtabs
          <PageErrorBoundary key={`${section.id}/${subtab.id}`}>
            <Suspense fallback={<p className="text-sm text-field-400">Loading…</p>}>{subtab.render()}</Suspense>
          </PageErrorBoundary>
        )}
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
// the battalion office door. Each office links straight to each of its tools
// (the blurb is the office name's hover hint, since the buttons already
// name every tool).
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
            <li
              key={s.id}
              className={`border-l-4 border-t border-field-200 first:border-t-0 ${ready ? "border-l-inf-600" : "border-l-transparent"}`}
            >
              {ready ? (
                <div className="px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-5">
                  <a
                    href={`#/${s.id}`}
                    title={s.blurb}
                    className="font-stencil text-2xl leading-tight text-field-900 hover:text-inf-700 sm:text-3xl"
                  >
                    {s.label}
                  </a>
                  <div className="mt-3 flex shrink-0 flex-wrap gap-2 sm:mt-0 sm:max-w-[55%] sm:justify-end">
                    {s.subtabs.map((t) => (
                      <a
                        key={t.id}
                        href={`#/${s.id}/${t.id}`}
                        className="rounded-md border border-inf-600 bg-white px-3 py-1.5 text-sm font-semibold text-inf-700 hover:bg-inf-600 hover:text-white"
                      >
                        {t.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <a href={`#/${s.id}`} className="flex items-baseline justify-between gap-4 px-4 py-4 hover:bg-field-100 sm:px-5">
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
