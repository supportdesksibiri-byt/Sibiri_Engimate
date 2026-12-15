import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, PageHeader } from "@/components/ui";
import { Author } from "@/features/community/Author";
import { usePageMeta } from "@/lib/usePageMeta";
import { moderationApi, type ReportedPost } from "./api";

function Reported({ post }: { post: ReportedPost }) {
  const client = useQueryClient();
  const decide = useMutation({
    mutationFn: (action: "remove" | "keep") => moderationApi[action](post),
    onSuccess: () => client.invalidateQueries({ queryKey: ["moderation"] }),
  });
  const what = post.kind === "questions" ? "Question" : "Answer";

  return (
    <li>
      <Card className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-soft px-2.5 py-0.5 text-pri">{what}</span>
          <span className="text-warn">
            {post.reports} report{post.reports === 1 ? "" : "s"}
          </span>
        </div>
        <h2 className="font-display font-semibold break-words">
          {post.kind === "answers" && <span className="text-mute">Answer to: </span>}
          {post.title}
        </h2>
        {post.text && <p className="text-sm break-words whitespace-pre-wrap">{post.text}</p>}
        <Author author={post.author} createdAt={post.createdAt} />
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={decide.isPending}
            onClick={() => {
              const warning =
                post.kind === "questions"
                  ? "Remove this question and all its answers?"
                  : "Remove this answer?";
              if (window.confirm(warning)) decide.mutate("remove");
            }}
          >
            Remove post
          </Button>
          <Button
            variant="outline"
            disabled={decide.isPending}
            onClick={() => decide.mutate("keep")}
          >
            Keep it
          </Button>
        </div>
        {decide.error && (
          <p role="alert" className="text-sm font-semibold text-warn">
            {decide.error.message}
          </p>
        )}
      </Card>
    </li>
  );
}

/** Posts that students reported (F-65). */
export default function CommunityAdminPage() {
  usePageMeta("Community reports - EngiMate", "Check the posts that students reported.");
  const reports = useQuery({ queryKey: ["moderation"], queryFn: moderationApi.reports });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        icon="chat"
        title="Reported posts"
        hint="Remove what breaks the rules. Keep what is fine."
      />
      {reports.isPending && <p className="text-sm text-mute">Loading reports…</p>}
      {reports.error && (
        <p role="alert" className="text-sm font-semibold text-warn">
          {reports.error.message}
        </p>
      )}
      {reports.data?.length === 0 && (
        <Card className="border-dashed text-center">
          <p className="text-sm text-mute">Nothing to check. No post is reported.</p>
        </Card>
      )}
      <ul className="space-y-3">
        {reports.data?.map((post) => (
          <Reported key={post._id} post={post} />
        ))}
      </ul>
    </div>
  );
}
