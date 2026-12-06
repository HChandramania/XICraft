"use client";

import { useMemo, useState } from "react";
import { FlaskConical, History, Radio, RefreshCw, SearchX } from "lucide-react";
import type { MatchListResponse, MatchSource } from "@/types/api";
import { matchesApi, IS_MOCK } from "@/lib/api";
import { useQuery } from "@/hooks/use-query";
import { Tabs, TabsList, TabsTrigger, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/feedback";
import { Tooltip } from "@/components/ui/tooltip";
import { SiteFooter } from "@/components/layout/app-shell";
import { Hero } from "./hero";
import { MatchCard, MatchCardSkeleton } from "./match-card";
import { timeAgo } from "@/lib/utils";
import { PUBLIC_RELEASE } from "@/lib/release";

const SOURCES: { value: MatchSource; label: string; icon: typeof Radio }[] = [
  { value: "live", label: "Live", icon: Radio },
  { value: "historical", label: "Historical", icon: History },
  { value: "demo", label: "Demo", icon: FlaskConical },
].filter((s) => !PUBLIC_RELEASE || s.value !== "historical") as { value: MatchSource; label: string; icon: typeof Radio }[];

export function MatchCentre() {
  // Demo is the permitted fallback while live/replay data is gated.
  const [source, setSource] = useState<MatchSource>("demo");
  const [search, setSearch] = useState("");
  const [league, setLeague] = useState("all");

  const list = useQuery((signal) => matchesApi.list(source, signal), [source]);
  const featuredQ = useQuery((signal) => matchesApi.list("demo", signal), []);
  const featured = featuredQ.data?.matches.find((m) => m.eligibility.eligible) ?? null;

  const competitions = useMemo(
    () => [...new Set(list.data?.matches.map((m) => m.competition) ?? [])].sort(),
    [list.data],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list.data?.matches ?? []).filter(
      (m) =>
        (league === "all" || m.competition === league) &&
        (!q || [m.home.name, m.away.name, m.home.short_name, m.away.short_name].some((n) => n.toLowerCase().includes(q))),
    );
  }, [list.data, search, league]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Hero
        featured={featured}
        featuredLoading={featuredQ.status === "loading"}
        source={source}
        onPickSource={(s) => {
          setSource(s);
          setLeague("all");
        }}
        search={search}
        onSearch={setSearch}
      />

      <section id="matches" className="scroll-mt-4 px-3 py-10 sm:px-5 lg:px-10" aria-labelledby="matches-title">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">Match Centre</p>
              <h2 id="matches-title" className="mt-2 font-display text-4xl font-bold uppercase leading-none tracking-wide sm:text-5xl">
                Pick your checkpoint
              </h2>
              <p className="mt-3 max-w-xl text-sm text-muted">
                {PUBLIC_RELEASE ? "Choose a supported live checkpoint where available, or a labelled synthetic demo. Historical replay is deferred." : "Choose a frozen moment from a live match, a historical replay or a labelled synthetic demo."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Tabs value={source} onValueChange={(v) => { setSource(v as MatchSource); setLeague("all"); }}>
                <TabsList aria-label="Match source">
                  {SOURCES.map(({ value, label, icon: Icon }) => (
                    <TabsTrigger key={value} value={value}>
                      <Icon aria-hidden /> {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <Tooltip content="Fetch the latest list from the backend">
                <Button variant="outline" size="icon-sm" onClick={() => list.refetch()} disabled={list.refreshing || list.status === "loading"} aria-label="Refresh matches">
                  <RefreshCw className={list.refreshing ? "animate-spin" : undefined} />
                </Button>
              </Tooltip>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {list.status === "success" ? <Freshness data={list.data} /> : null}
            {competitions.length > 1 ? (
              <div className="w-48">
                <Select value={league} onValueChange={setLeague}>
                  <SelectTrigger aria-label="Filter by competition" className="h-8 rounded-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All competitions</SelectItem>
                    {competitions.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            {search ? (
              <Badge variant="outline">
                Search: “{search}”
                <button type="button" className="ml-1 cursor-pointer text-fg/60 hover:text-fg" onClick={() => setSearch("")} aria-label="Clear search">
                  ×
                </button>
              </Badge>
            ) : null}
          </div>

          <div className="mt-6" aria-live="polite" aria-busy={list.status === "loading"}>
            {list.status === "loading" ? (
              <Grid>
                {Array.from({ length: 3 }, (_, i) => (
                  <MatchCardSkeleton key={i} />
                ))}
              </Grid>
            ) : list.status === "error" ? (
              <Alert
                tone="danger"
                title="Matches couldn't be loaded"
                action={
                  <>
                    <Button size="sm" variant="white" onClick={() => list.retry()}>
                      Try again
                    </Button>
                    {source !== "demo" ? (
                      <Button size="sm" variant="outline" onClick={() => setSource("demo")}>
                        Open synthetic demos
                      </Button>
                    ) : null}
                  </>
                }
              >
                {list.error.message}
              </Alert>
            ) : list.data.state === "provider_unavailable" || list.data.state === "replay_unavailable" ? (
              <Alert
                tone="neutral"
                icon={list.data.state === "provider_unavailable" ? Radio : History}
                title={list.data.state === "provider_unavailable" ? "Live matches aren't available" : "Historical replays aren't available"}
                action={
                  <Button size="sm" variant="white" onClick={() => setSource("demo")}>
                    <FlaskConical /> Try a synthetic demo
                  </Button>
                }
              >
                {list.data.message}
              </Alert>
            ) : list.data.matches.length === 0 ? (
              <Alert
                tone="neutral"
                title="No matches right now"
                action={
                  <Button size="sm" variant="outline" onClick={() => list.refetch()}>
                    <RefreshCw /> Refresh
                  </Button>
                }
              >
                {list.data.message ?? "There are no checkpoints in this list. Check back later or try another source."}
              </Alert>
            ) : filtered.length === 0 ? (
              <Alert
                tone="neutral"
                icon={SearchX}
                title="No matches fit your filters"
                action={
                  <Button size="sm" variant="outline" onClick={() => { setSearch(""); setLeague("all"); }}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <>
                {list.data.message ? <p className="mb-4 text-xs text-muted">{list.data.message}</p> : null}
                <Grid>
                  {filtered.map((m) => (
                    <MatchCard key={m.id} match={m} featured={m.id === featured?.id} />
                  ))}
                </Grid>
              </>
            )}
          </div>

          {IS_MOCK ? (
            <p className="mt-8 text-center text-xs text-subtle">
              Running on the built-in mock backend · All matches shown are synthetic.
            </p>
          ) : null}
        </div>
      </section>
      <div className="mt-auto">
        <SiteFooter />
      </div>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function Freshness({ data }: { data: MatchListResponse }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      <span>{data.fetched_at ? `Retrieved ${timeAgo(data.fetched_at)}` : "Retrieval/source update time unavailable"}</span>
      {data.stale ? <Badge variant="warn">Stale data</Badge> : null}
      {data.coverage === "partial" ? (
        <Tooltip content="Some matches or fields may be missing from this list.">
          <Badge variant="warn" tabIndex={0}>
            Partial coverage
          </Badge>
        </Tooltip>
      ) : null}
    </div>
  );
}
