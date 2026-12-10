import { useLocation } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { Card } from "@/components/ui";
import { MODULES } from "@/content/product";
import { STUDENT_NAV } from "./nav";

/** Which SRS modules each sidebar section will contain. */
const SECTION_MODULES: Record<string, string[]> = {
  "/student/syllabus": ["m2"],
  "/student/exams": ["m4"],
  "/student/labs": ["m3"],
  "/student/planner": ["m6"],
  "/student/community": ["m9"],
  "/student/career": ["m10", "m8", "m11"],
  "/student/settings": ["m12"],
};

export default function ComingSoon() {
  const { pathname } = useLocation();
  const item = STUDENT_NAV.find((n) => n.to === pathname);
  const modules = MODULES.filter((m) => SECTION_MODULES[pathname]?.includes(m.id));

  return (
    <div className="mt-6 animate-rise space-y-5">
      <Card className="flex flex-wrap items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-soft text-pri">
          <Icon name={item?.icon ?? "rocket"} size={28} />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold">{item?.label ?? "This section"}</h2>
          <p className="text-mute">We are building this. Here is what is planned.</p>
        </div>
      </Card>
      {modules.map((m) => (
        <Card key={m.id}>
          <h3 className="font-display text-lg font-semibold">{m.name}</h3>
          <p className="mt-1 text-sm text-mute">{m.summary}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {m.features.map((f) => (
              <li
                key={f}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-bg2 px-4 py-3 text-sm font-medium"
              >
                {f}
                <span className="shrink-0 rounded-md bg-soft px-2 py-0.5 text-[11px] font-bold text-pri">
                  Soon
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
