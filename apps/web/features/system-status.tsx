"use client";
import { useQuery } from "@tanstack/react-query";
import type { HealthResponse } from "@webtivora/shared";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export function SystemStatus() {
  const { data, error, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["health"],
    queryFn: () => api<HealthResponse>("/health"),
  });

  return (
    <section aria-labelledby="status-heading" className="rounded-lg border border-border bg-muted/40 p-6">
      <h2 id="status-heading" className="text-lg font-semibold">Platform connection</h2>
      <div aria-live="polite" className="mt-3 text-sm">
        {isLoading && <p className="text-muted-foreground">Checking the API…</p>}
        {error && (
          <p className="text-destructive">
            The API is not reachable. Start it with <code>npm run dev:api</code> and check NEXT_PUBLIC_API_URL.
          </p>
        )}
        {data && (
          <dl className="grid grid-cols-[8rem_1fr] gap-y-1">
            <dt className="text-muted-foreground">API</dt>
            <dd className="text-success">{data.data.service} v{data.data.version}</dd>
            <dt className="text-muted-foreground">Database</dt>
            <dd className={data.data.database === "connected" ? "text-success" : "text-warning"}>{data.data.database}</dd>
            <dt className="text-muted-foreground">Uptime</dt>
            <dd>{data.data.uptimeSeconds}s</dd>
          </dl>
        )}
      </div>
      <Button variant="outline" className="mt-4" onClick={() => refetch()} disabled={isFetching}>
        Check again
      </Button>
    </section>
  );
}
