"use client";

import { useEffect, useRef, useState } from "react";
import type { MoveId } from "@/lib/moves";
import type { StageScene } from "@/lib/scene";

type Props = {
  move: MoveId;
  /** Changes on every pick, so choosing the same move again replays it. */
  playKey: number;
  imageUrl: string | null;
  hidden: boolean;
  onScene: (scene: StageScene | null) => void;
};

export function Stage({ move, playKey, imageUrl, hidden, onScene }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<StageScene | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive: StageScene | null = null;
    let cancelled = false;
    const el = canvas.current!;
    const box = el.parentElement!;
    const size = new ResizeObserver(() => alive?.resize(box.clientWidth, box.clientHeight));
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      alive?.setLoop(!motion.matches);
      alive?.replay();
    };

    import("@/lib/scene")
      .then(({ StageScene }) => {
        if (cancelled) return;
        alive = new StageScene(el);
        alive.setLoop(!motion.matches);
        size.observe(box);
        motion.addEventListener("change", onMotion);
        setScene(alive);
        onScene(alive);
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
      size.disconnect();
      motion.removeEventListener("change", onMotion);
      onScene(null);
      alive?.dispose();
    };
  }, [onScene]);

  useEffect(() => scene?.setMove(move), [scene, move, playKey]);
  useEffect(() => {
    scene?.setImage(imageUrl).catch(() => undefined);
  }, [scene, imageUrl]);
  useEffect(() => {
    if (hidden) scene?.pause();
    else scene?.replay();
  }, [scene, hidden]);

  return (
    <>
      <canvas ref={canvas} className="stage-canvas" data-ready={!!scene} aria-hidden />
      {failed && (
        <p className="stage-note">The live preview needs 3D graphics, which this browser has turned off. Generating still works.</p>
      )}
    </>
  );
}
