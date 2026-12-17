import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-16 px-4">
      <div className="rounded-lg border border-line bg-surface p-8 space-y-5">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-accent-soft text-accent-hover">
          <SearchX className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-ink">
            Incident record not found
          </h1>
          <p className="measure-prose text-base text-ink-muted">
            The post-incident review or page you requested does not exist or has been removed from the workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/"
            className="tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Return to PIR Dashboard
          </Link>
          <Link
            href="/archive"
            className="tb-interactive inline-flex min-h-[44px] items-center gap-2 rounded-md border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle"
          >
            Browse Incident Archive
          </Link>
        </div>
      </div>
    </div>
  );
}
