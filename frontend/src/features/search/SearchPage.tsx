import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import type { IconName } from "@/components/brand/Icon";
import { Card, CardHeader, Input } from "@/components/ui";
import { tasksApi } from "@/features/assignments/api";
import { communityApi } from "@/features/community/api";
import { dashboardApi } from "@/features/dashboard/api";
import { mindMapsApi } from "@/features/mindmaps/api";
import { usePageMeta } from "@/lib/usePageMeta";
import { ALL_PAGES } from "@/portals/student/nav";

type Hit = { label: string; to: string };

function Group({ icon, title, hits }: { icon: IconName; title: string; hits: Hit[] }) {
  if (hits.length === 0) return null;
  return (
    <Card>
      <CardHeader icon={icon} title={title} />
      <ul className="mt-3 space-y-1">
        {hits.map((hit, i) => (
          <li key={i}>
            <Link
              to={hit.to}
              className="block rounded-xl px-3 py-2 text-sm break-words no-underline hover:bg-soft"
            >
              {hit.label}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** One search over pages, subjects, assignments, mind maps and community (F-80). */
export default function SearchPage() {
  usePageMeta("Search - EngiMate", "Find anything in EngiMate.");
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const wanted = q.trim().toLowerCase();
  const on = wanted.length >= 2;
  const has = (text: string) => text.toLowerCase().includes(wanted);

  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });
  const tasks = useQuery({ queryKey: ["tasks"], queryFn: () => tasksApi.list(), enabled: on });
  const maps = useQuery({ queryKey: ["mindmaps"], queryFn: mindMapsApi.list, enabled: on });
  const posts = useQuery({
    queryKey: ["community", "search", wanted],
    queryFn: () => communityApi.list("new", "", wanted, 1),
    enabled: on,
  });

  return (
    <div className="mt-6 space-y-5">
      <Input
        label="Search EngiMate"
        type="search"
        icon="search"
        autoFocus
        value={q}
        onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
      />
      {!on ? (
        <p className="text-sm text-mute">Type at least 2 letters.</p>
      ) : (
        <>
          <Link
            to={`/student/exams?${new URLSearchParams({ q: q.trim() })}`}
            className="block text-sm font-semibold text-pri"
          >
            Search exam questions for “{q.trim()}”
          </Link>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <Group
              icon="compass"
              title="Pages"
              hits={ALL_PAGES.filter((p) => has(`${p.label} ${p.hint}`))}
            />
            <Group
              icon="book"
              title="Subjects"
              hits={(progress.data?.subjects ?? [])
                .filter((s) => has(s.name))
                .map((s) => ({ label: s.name, to: "/student/syllabus" }))}
            />
            <Group
              icon="check"
              title="Assignments"
              hits={(tasks.data ?? [])
                .filter((t) => has(t.title))
                .map((t) => ({ label: t.title, to: "/student/assignments" }))}
            />
            <Group
              icon="nodes"
              title="Mind maps"
              hits={(maps.data ?? [])
                .filter((m) => has(m.title))
                .map((m) => ({ label: m.title, to: "/student/mindmaps" }))}
            />
            <Group
              icon="users"
              title="Community"
              hits={(posts.data?.items ?? []).map((p) => ({
                label: p.title,
                to: "/student/community",
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
