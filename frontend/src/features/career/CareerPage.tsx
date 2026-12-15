import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { Button, Card, CardHeader, cn, Input } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { ApiRequestError } from "@/lib/api-client";
import { usePageMeta } from "@/lib/usePageMeta";
import { careerApi, type Year } from "./api";

const PARTS = [
  { key: "skills", label: "Skills to learn", icon: "book" },
  { key: "projects", label: "Projects to build", icon: "flask" },
  { key: "prepare", label: "Get ready for placements", icon: "briefcase" },
] as const;

/** One stop on the timeline. */
function YearStep({ plan, current, done }: { plan: Year; current: boolean; done: boolean }) {
  return (
    <li className="group relative sm:pl-16">
      <span
        aria-hidden="true"
        className="absolute top-12 bottom-[-20px] left-[21px] hidden w-0.5 bg-line group-last:hidden sm:block"
      />
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-4 left-0 hidden size-11 items-center justify-center rounded-full font-display font-bold sm:flex",
          current ? "bg-brand text-white shadow-glow" : "bg-soft text-pri",
        )}
      >
        {done ? <Icon name="check" size={18} strokeWidth={2.5} /> : plan.year}
      </span>
      <Card className={cn(current && "border-pri ring-2 ring-pri/25")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold">Year {plan.year}</h3>
          {current && (
            <span className="rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold text-onamb">
              You are here
            </span>
          )}
        </div>
        <div className="grid gap-x-6 md:grid-cols-3">
          {PARTS.map((part) => (
            <div key={part.key}>
              <h4 className="mt-3 flex items-center gap-2 text-sm font-semibold text-pri">
                <Icon name={part.icon} size={16} />
                {part.label}
              </h4>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm break-words">
                {plan[part.key].map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </li>
  );
}

/** Career roadmap by branch (F-68). */
export default function CareerPage() {
  usePageMeta("Career roadmap - EngiMate", "A year-by-year plan for your branch.");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState<string>();
  const saved = useQuery({ queryKey: ["career"], queryFn: careerApi.plan });
  const make = useMutation({
    mutationFn: careerApi.make,
    onSuccess: (plan) => queryClient.setQueryData(["career"], plan),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ai", "usage"] }),
  });
  const plan = saved.data;
  // the box shows the saved goal until the student types something else
  const goal = typed ?? plan?.goal ?? "";
  const year = user?.semester ? Math.ceil(user.semester / 2) : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!make.isPending) make.mutate({ goal: goal.trim() });
  };

  return (
    <div className="mt-6 animate-rise space-y-5">
      <Card>
        <CardHeader icon="rocket" tone="brand" title="Your career roadmap" />
        <p className="mt-3 text-sm text-mute">
          {plan
            ? `Made for ${plan.branch}. Make a new one if your branch or goal changes.`
            : "A plan for all four years, made for your branch."}
        </p>
        <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              label="Your goal (optional)"
              placeholder="For example: software developer, core company, higher studies"
              maxLength={100}
              value={goal}
              onChange={(e) => setTyped(e.target.value)}
            />
          </div>
          <Button type="submit" loading={make.isPending} disabled={saved.isPending}>
            {plan ? "Make a new plan" : "Make my plan"}
          </Button>
        </form>
        {make.isPending && (
          <p role="status" className="mt-3 text-sm text-mute">
            The AI is writing your plan. This can take a few minutes.
          </p>
        )}
        {(make.isError || saved.isError) && (
          <p role="alert" className="mt-3 text-sm font-medium text-warn">
            {(make.error ?? saved.error)?.message}{" "}
            {make.error instanceof ApiRequestError && make.error.code === "NO_BRANCH" && (
              <Link to="/student/settings" className="font-semibold text-pri">
                Open Settings
              </Link>
            )}
          </p>
        )}
      </Card>

      {plan && (
        <>
          <ol className="space-y-5">
            {plan.years.map((y) => (
              <YearStep
                key={y.year}
                plan={y}
                current={y.year === year}
                done={year !== undefined && y.year < year}
              />
            ))}
          </ol>
          <p className="text-xs text-mute">
            Written by AI as a starting point. Talk to your teachers and seniors too.
          </p>
        </>
      )}
    </div>
  );
}
