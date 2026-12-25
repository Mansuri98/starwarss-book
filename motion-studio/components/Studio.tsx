"use client";

import { createBrowserClient } from "@supabase/ssr";
import { RotateCcw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { draftBackend } from "@/lib/backend-draft";
import { liveBackend, RequestError } from "@/lib/backend-live";
import type { StartFrame } from "@/lib/image";
import { MOVE_IDS, type MoveId, MOVES } from "@/lib/moves";
import { estimateUsd, formatUsd } from "@/lib/pricing";
import type { StageScene } from "@/lib/scene";
import {
  ASPECTS, aspectRatio, isActive, MAX_PROMPT, MAX_SECONDS, MIN_SECONDS, nearestAspect, type Project, RESOLUTIONS, type Shot, shotSchema,
} from "@/lib/types";
import { MoveIcon } from "./MoveIcon";
import { Player } from "./Player";
import { Projects } from "./Projects";
import { SignIn } from "./SignIn";
import { Stage } from "./Stage";
import { Uploader } from "./Uploader";

export type StudioProps = {
  /** Null runs the studio in draft mode. */
  live: { url: string; key: string } | null;
  user: { id: string; email: string } | null;
  signInFailed?: boolean;
  /** Off where the page is embedded and downloads are blocked. */
  canDownload?: boolean;
};

const FORM_KEY = "lacquer.form";
const START: Shot = {
  mode: "image", prompt: "", move: "orbit", aspect: "16:9", resolution: "720p", duration: 5, audio: true,
};
const EXAMPLES = [
  "Morning light slides across the table and the glaze catches it",
  "Steam rises from a cup while rain runs down the window behind it",
  "ضوء الغروب يمر ببطء فوق كثبان الرمل والريح تحرك الغبار",
];
const PHASE: Record<Project["status"], string> = {
  submitting: "Sending your shot", queued: "In line at the video model", rendering: "Rendering your video",
  saving: "Saving to your projects", done: "", failed: "",
};

export function Studio({ live, user, signInFailed, canDownload = true }: StudioProps) {
  const [shot, setShot] = useState<Shot>(START);
  const [image, setImage] = useState<StartFrame | null>(null);
  const [playKey, setPlayKey] = useState(0);
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [draftProgress, setDraftProgress] = useState<number | null>(null);
  const [error, setError] = useState(signInFailed ? "That sign in link did not work. Ask for a new one and open it in this browser." : "");
  const [asking, setAsking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const scene = useRef<StageScene | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const abort = useRef(new AbortController());
  /** Kept after a failed request, so pressing Generate again retries instead of paying twice. */
  const pending = useRef<{ id: string; key: string } | null>(null);

  const supabase = useMemo(() => (live ? createBrowserClient(live.url, live.key) : null), [live?.url, live?.key]);
  const signedOut = !!live && !user;
  const backend = useMemo(() => {
    if (supabase) return user ? liveBackend(supabase, user.id) : null;
    return draftBackend({ scene: () => scene.current, onProgress: setDraftProgress, signal: () => abort.current.signal });
  }, [supabase, user?.id]);

  const set = <K extends keyof Shot>(key: K, value: Shot[K]) => setShot((s) => ({ ...s, [key]: value }));
  const onScene = useCallback((s: StageScene | null) => { scene.current = s; }, []);
  const put = useCallback((p: Project) => {
    setProjects((all) => (all?.some((x) => x.id === p.id) ? all.map((x) => (x.id === p.id ? p : x)) : [p, ...(all ?? [])]));
  }, []);

  // The form survives the trip to the inbox and back when signing in.
  useEffect(() => {
    try {
      const saved = shotSchema.safeParse(JSON.parse(localStorage.getItem(FORM_KEY) ?? "null"));
      if (saved.success) setShot(saved.data);
    } catch {}
  }, []);
  useEffect(() => {
    if (shot === START) return;
    try { localStorage.setItem(FORM_KEY, JSON.stringify(shot)); } catch {}
  }, [shot]);

  useEffect(() => {
    let stale = false;
    backend?.list().then((l) => !stale && setProjects(l)).catch((e) => {
      if (stale) return;
      setProjects([]);
      setError(e.message);
    });
    return () => { stale = true; };
  }, [backend]);

  // One poll loop for everything unfinished, including videos started on another visit.
  const activeIds = (projects ?? []).filter((p) => isActive(p.status)).map((p) => p.id).join(",");
  useEffect(() => {
    if (!activeIds || !backend) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let wait = 4000;
    const poll = async () => {
      const results = await Promise.allSettled(activeIds.split(",").map((id) => backend.refresh(id)));
      if (stopped) return;
      for (const r of results) if (r.status === "fulfilled") put(r.value);
      wait = results.some((r) => r.status === "rejected") ? Math.min(wait * 2, 30000) : 4000;
      timer = setTimeout(poll, wait);
    };
    timer = setTimeout(poll, wait);
    return () => { stopped = true; clearTimeout(timer); };
  }, [activeIds, backend, put]);

  const current = projects?.find((p) => p.id === selected) ?? null;
  const frameAspect = current?.aspect ?? shot.aspect;
  const watching = !!current?.videoUrl;
  const busy = sending || draftProgress !== null;

  const pickImage = (f: StartFrame | null) => {
    setImage((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return f;
    });
    setSelected(null);
    if (f) set("aspect", nearestAspect(f.width, f.height));
  };
  const pickMove = (m: MoveId) => {
    set("move", m);
    setSelected(null);
    setPlayKey((k) => k + 1);
  };
  const select = (id: string | null) => {
    setSelected(id);
    setConfirming(false);
    if (id) stage.current?.scrollIntoView({ block: "nearest" });
  };

  const generate = async () => {
    if (busy) return;
    setError("");
    if (!backend) return setAsking(true);
    if (shot.mode === "image" && !image) return setError("Add an image first, or switch to Text.");
    if (shot.mode === "text" && !shot.prompt.trim()) return setError("Describe the shot first.");

    const key = JSON.stringify([shot, image?.url]);
    if (pending.current?.key !== key) pending.current = { id: crypto.randomUUID(), key };
    abort.current = new AbortController();
    select(null);
    setSending(true);
    if (backend.kind === "draft") setDraftProgress(0);
    stage.current?.scrollIntoView({ block: "nearest" });
    try {
      const project = await backend.create(pending.current.id, { ...shot, prompt: shot.prompt.trim() }, image);
      pending.current = null;
      put(project);
      setSelected(project.id);
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      if (e instanceof RequestError && e.status === 401) setAsking(true);
      // The server answered with a clear no, so the next try is a new video.
      if (e instanceof RequestError && e.status >= 400 && e.status < 500) pending.current = null;
      setError((e as Error).message);
    } finally {
      setSending(false);
      setDraftProgress(null);
    }
  };

  const reuse = (p: Project) => {
    const { mode, prompt, move, aspect, resolution, duration, audio } = p;
    setShot({ mode, prompt, move, aspect, resolution, duration, audio });
    select(null);
  };
  const remove = async (p: Project) => {
    if (!confirming) return setConfirming(true);
    try {
      await backend?.remove(p.id);
      setProjects((all) => all?.filter((x) => x.id !== p.id) ?? null);
      select(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const phase = draftProgress !== null
    ? { text: "Filming your draft", progress: draftProgress }
    : sending
      ? { text: PHASE.submitting, progress: null }
      : current && isActive(current.status)
        ? { text: PHASE[current.status], progress: current.progress }
        : null;

  return (
    <div className="studio">
      <header className="top">
        <h1 className="mark">Lacquer</h1>
        {live ? (
          user ? (
            <form action="/" onSubmit={async (e) => { e.preventDefault(); await supabase?.auth.signOut(); location.assign("/"); }}>
              <span className="who">{user.email}</span>
              <button className="btn btn-small" type="submit">Sign out</button>
            </form>
          ) : (
            <button type="button" className="btn btn-small" onClick={() => setAsking(true)}>Sign in</button>
          )
        ) : (
          <p className="quiet">Draft mode. Films the 3D preview, no AI model connected.</p>
        )}
      </header>

      <main className="desk">
        <div className="view">
          <div className="stage-room" ref={stage} style={{ "--ar": aspectRatio(frameAspect) } as React.CSSProperties}>
            <div className="stage">
              <Stage move={shot.move} playKey={playKey} imageUrl={shot.mode === "image" ? (image?.url ?? null) : null} hidden={watching} onScene={onScene} />
              {current?.videoUrl && <Player key={current.id} project={current} canDownload={canDownload} />}
              {phase && (
                <div className="phase" role="status">
                  <span>{phase.text}{phase.progress !== null && <b>{phase.progress}%</b>}</span>
                  <div className="bar" data-endless={phase.progress === null}><i style={{ width: `${phase.progress ?? 30}%` }} /></div>
                  {draftProgress !== null && <button type="button" className="btn btn-small" onClick={() => abort.current.abort()}>Stop</button>}
                </div>
              )}
              {current?.status === "failed" && !phase && (
                <div className="phase"><span role="alert">{current.error}</span></div>
              )}
            </div>
          </div>
          {current && !phase ? (
            <div className="caption">
              <p dir="auto">{current.prompt || MOVES[current.move].direction}</p>
              <p className="quiet">
                {MOVES[current.move].label}, {current.duration} s, {backend?.kind === "draft" ? "free draft" : current.resolution}
                {!!current.costUsd && `, cost ${formatUsd(current.costUsd)}`}
              </p>
              {current.availableUntil && (
                <p className="error">This file was too large to save here. Download it before {new Date(current.availableUntil).toLocaleString()}.</p>
              )}
              <div className="row">
                <button type="button" className="btn btn-small" onClick={() => select(null)}>Back to preview</button>
                <button type="button" className="btn btn-small" onClick={() => reuse(current)}><RotateCcw aria-hidden />Use these settings</button>
                <button type="button" className="btn btn-small" data-danger={confirming} onClick={() => remove(current)}>
                  <Trash2 aria-hidden />{confirming ? "Delete for good?" : "Delete"}
                </button>
              </div>
            </div>
          ) : (
            <p className="caption quiet">Live preview of the camera move{shot.mode === "text" ? " on a sample scene" : image ? " on your image" : ". Add an image to try it on your own shot"}.</p>
          )}
          <Projects projects={projects} selected={selected} signedOut={signedOut} onSelect={select} />
        </div>

        <form className="console slab" onSubmit={(e) => { e.preventDefault(); generate(); }}>
          <div className="controls">
            <fieldset className="switch">
              <legend className="sr">Start from</legend>
              {(["image", "text"] as const).map((m) => (
                <label key={m}>
                  <input type="radio" name="mode" checked={shot.mode === m} onChange={() => { set("mode", m); setSelected(null); }} />
                  <span>{m === "image" ? "Image" : "Text"}</span>
                </label>
              ))}
            </fieldset>

            {shot.mode === "image" && <Uploader image={image} onChange={pickImage} />}

            <div>
              <label className="label" htmlFor="prompt">{shot.mode === "image" ? "What happens in the shot" : "Describe the shot"}</label>
              <textarea
                id="prompt" className="field" dir="auto" rows={3} maxLength={MAX_PROMPT} value={shot.prompt}
                placeholder={shot.mode === "image" ? "Describe the motion" : "Subject, place, light, action"}
                onChange={(e) => set("prompt", e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); generate(); } }}
              />
              {shot.mode === "text" && !shot.prompt && (
                <div className="examples">
                  {EXAMPLES.map((x) => <button key={x} type="button" dir="auto" onClick={() => set("prompt", x)}>{x}</button>)}
                </div>
              )}
            </div>

            <fieldset>
              <legend className="label">Camera</legend>
              <div className="moves">
                {MOVE_IDS.map((m) => (
                  <label key={m} className="key">
                    <input type="radio" name="move" checked={shot.move === m} onChange={() => pickMove(m)} onClick={() => shot.move === m && pickMove(m)} />
                    <span><MoveIcon move={m} />{MOVES[m].label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="label">Frame</legend>
              <div className="aspects">
                {ASPECTS.map((a) => (
                  <label key={a} className="key">
                    <input type="radio" name="aspect" checked={shot.aspect === a} onChange={() => { set("aspect", a); setSelected(null); }} />
                    <span><i style={{ aspectRatio: aspectRatio(a), [aspectRatio(a) >= 1 ? "width" : "height"]: 20 }} />{a}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label className="label" htmlFor="seconds">Length <output htmlFor="seconds">{shot.duration} seconds</output></label>
              <input
                id="seconds" type="range" className="range" min={MIN_SECONDS} max={MAX_SECONDS} value={shot.duration}
                onChange={(e) => set("duration", Number(e.target.value))}
                style={{ "--fill": `${((shot.duration - MIN_SECONDS) / (MAX_SECONDS - MIN_SECONDS)) * 100}%` } as React.CSSProperties}
              />
            </div>

            {live && (
              <div className="pair">
                <fieldset className="switch">
                  <legend className="label">Quality</legend>
                  {RESOLUTIONS.map((r) => (
                    <label key={r}>
                      <input type="radio" name="resolution" checked={shot.resolution === r} onChange={() => set("resolution", r)} />
                      <span>{r}</span>
                    </label>
                  ))}
                </fieldset>
                <label className="toggle">
                  <span className="label">Sound</span>
                  <input type="checkbox" role="switch" checked={shot.audio} onChange={(e) => set("audio", e.target.checked)} />
                </label>
              </div>
            )}
          </div>

          <div className="go">
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-hot btn-go" disabled={busy}>
              <span>{live ? "Generate" : "Film free draft"}</span>
              {live && <span className="price">about {formatUsd(estimateUsd(shot.resolution, shot.duration))}</span>}
            </button>
          </div>
        </form>
      </main>

      {supabase && <SignIn supabase={supabase} open={asking} onClose={() => setAsking(false)} />}
    </div>
  );
}
