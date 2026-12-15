import { Card, IconTile, PageHeader } from "@/components/ui";
import { Preview } from "@/features/tools/kit";

const TOOLS = [
  { title: "Teacher and mentor approval", icon: "users", text: "Approve new staff accounts." },
  { title: "Licence seats", icon: "briefcase", text: "See who is using your college's seats." },
  { title: "Placement drives", icon: "rocket", text: "Announce companies and dates." },
  { title: "College analytics", icon: "chart", text: "How students are using EngiMate." },
] as const;

export default function CollegeAdminDashboard() {
  return (
    <div className="space-y-5">
      <PageHeader icon="home" title="College admin" hint="Look after your college." />
      <Preview>these tools are not working yet.</Preview>
      <div className="grid gap-5 sm:grid-cols-2">
        {TOOLS.map((tool) => (
          <Card key={tool.title} className="flex gap-4 opacity-80">
            <IconTile name={tool.icon} size={48} />
            <div>
              <h2 className="font-display text-lg font-bold">{tool.title}</h2>
              <p className="mt-1 text-sm text-mute">{tool.text}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
