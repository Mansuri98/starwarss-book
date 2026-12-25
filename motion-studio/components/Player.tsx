"use client";

import { Download, Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Player({ project, canDownload }: { project: Project; canDownload: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(project.duration);
  const [muted, setMuted] = useState(!project.audio);
  const [broken, setBroken] = useState(false);

  // timeupdate fires about four times a second, too coarse for a smooth playhead.
  useEffect(() => {
    if (!playing) return;
    let raf = requestAnimationFrame(function tick() {
      if (video.current) setTime(video.current.currentTime);
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = () => {
    const v = video.current!;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
  };
  const seek = (t: number) => {
    video.current!.currentTime = t;
    setTime(t);
  };
  const fullscreen = () => {
    const v = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (v.requestFullscreen) v.requestFullscreen().catch(() => undefined);
    else v.webkitEnterFullscreen?.();
  };

  if (broken) {
    return <p className="stage-note">This video could not be loaded. Its link may have expired. Reload the page to get a new one.</p>;
  }

  return (
    <div className="player">
      <video
        ref={video}
        src={project.videoUrl!}
        muted={muted}
        loop
        autoPlay
        playsInline
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setBroken(true)}
        // Recorded drafts report an endless length, so fall back to the one we asked for.
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setLength(e.currentTarget.duration)}
        onSeeked={(e) => setTime(e.currentTarget.currentTime)}
      />
      <div className="transport">
        <button type="button" className="icon-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause /> : <Play />}
        </button>
        <input
          type="range"
          className="range"
          aria-label="Position"
          aria-valuetext={`${clock(time)} of ${clock(length)}`}
          min={0}
          max={length}
          step={0.05}
          value={Math.min(time, length)}
          onChange={(e) => seek(Number(e.target.value))}
          style={{ "--fill": `${(Math.min(time, length) / length) * 100}%` } as React.CSSProperties}
        />
        <span className="clock">{clock(time)} / {clock(length)}</span>
        {project.audio && (
          <button type="button" className="icon-btn" onClick={() => setMuted(!muted)} aria-label={muted ? "Unmute" : "Mute"}>
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
        )}
        <button type="button" className="icon-btn" onClick={fullscreen} aria-label="Full screen"><Maximize /></button>
        {canDownload && (
          <a className="icon-btn" href={project.downloadUrl!} download={`lacquer-${project.id.slice(0, 8)}`} aria-label="Download video">
            <Download />
          </a>
        )}
      </div>
    </div>
  );
}
