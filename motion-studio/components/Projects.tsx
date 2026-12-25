"use client";

import { isActive, type Project } from "@/lib/types";
import { MOVES } from "@/lib/moves";

type Props = { projects: Project[] | null; selected: string | null; signedOut: boolean; onSelect: (id: string) => void };

const STATE: Record<Project["status"], string> = {
  submitting: "Sending", queued: "In line", rendering: "Rendering", saving: "Saving", done: "", failed: "Failed",
};

export function Projects({ projects, selected, signedOut, onSelect }: Props) {
  return (
    <section className="projects" aria-labelledby="projects-title">
      <h2 id="projects-title">Projects</h2>
      {signedOut ? (
        <p className="quiet">Sign in to see your saved videos and prompts.</p>
      ) : projects === null ? (
        <div className="reel" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="shot shot-skeleton" />)}</div>
      ) : projects.length === 0 ? (
        <p className="quiet">Finished videos land here with the prompt and settings that made them.</p>
      ) : (
        <ul className="reel">
          {projects.map((p) => (
            <li key={p.id}>
              <button type="button" className="shot" aria-pressed={p.id === selected} onClick={() => onSelect(p.id)}>
                <span className="shot-pic">
                  {p.videoUrl && <video src={`${p.videoUrl}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden />}
                  {p.status !== "done" && (
                    <span className="shot-state" data-failed={p.status === "failed"}>
                      {isActive(p.status) && p.progress !== null ? `${p.progress}%` : STATE[p.status]}
                    </span>
                  )}
                </span>
                <span className="shot-name" dir="auto">{p.prompt || MOVES[p.move].label}</span>
                <span className="shot-meta">{MOVES[p.move].label}, {p.duration} s</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
