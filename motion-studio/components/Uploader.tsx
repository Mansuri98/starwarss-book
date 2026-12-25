"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { prepareImage, type StartFrame } from "@/lib/image";

export function Uploader({ image, onChange }: { image: StartFrame | null; onChange: (f: StartFrame | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const take = async (file: File | undefined | null) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await prepareImage(file));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const latest = useRef(take);
  latest.current = take;

  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        latest.current(file);
      }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  return (
    <div>
      <div
        className="drop"
        data-over={over}
        data-filled={!!image}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
      >
        <button type="button" className="drop-hit" onClick={() => input.current?.click()} disabled={busy}>
          {image ? (
            <>
              <img src={image.url} alt="Your start frame" />
              <span className="drop-text"><strong>Start frame</strong><span>{image.width} × {image.height}. Tap to replace.</span></span>
            </>
          ) : (
            <>
              <ImagePlus aria-hidden />
              <span className="drop-text">
                <strong>{busy ? "Reading image" : "Upload image"}</strong>
                <span>Drop, paste or tap. The video starts on this frame.</span>
              </span>
            </>
          )}
        </button>
        {image && (
          <button type="button" className="icon-btn drop-clear" onClick={() => onChange(null)} aria-label="Remove image"><X /></button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
