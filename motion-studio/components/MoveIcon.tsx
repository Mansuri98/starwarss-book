import type { MoveId } from "@/lib/moves";

/** Each icon shows the subject (dot) and the path the camera takes. */
const PATHS: Record<MoveId, React.ReactNode> = {
  locked: <><circle cx="12" cy="7" r="2.2" /><path d="M9 14h6v3H9zM10 17l-2.5 4M14 17l2.5 4" /></>,
  push: <><circle cx="12" cy="5" r="2.2" /><path d="M12 21V11M8.5 14.5 12 11l3.5 3.5" /></>,
  pull: <><circle cx="12" cy="5" r="2.2" /><path d="M12 11v10M8.5 17.5 12 21l3.5-3.5" /></>,
  orbit: <><circle cx="12" cy="9" r="2.2" /><path d="M3 9c0 6 4 9.5 9 9.5s9-3.5 9-9.5M17.8 12 21 9l2 3.7" /></>,
  crane: <><circle cx="17.5" cy="16" r="2.2" /><path d="M5 21C5 13 7 7 13 4.5M8.6 3.4 13 4.5l-1.6 4.2" /></>,
  pan: <><circle cx="12" cy="6" r="2.2" /><path d="M3 16h18M17.5 12.5 21 16l-3.5 3.5" /></>,
  crash: <><circle cx="12" cy="12" r="2.2" /><path d="M3 3l5 5M21 3l-5 5M3 21l5-5M21 21l-5-5M8 4.5V8H4.5M16 4.5V8h3.5M8 19.5V16H4.5M16 19.5V16h3.5" /></>,
  handheld: <><circle cx="12" cy="6" r="2.2" /><path d="M3 16.5c1.5-3 3-3 4.5 0s3 3 4.500 0 3-3 4.500 0 3 3 4.500 0" /></>,
};

export function MoveIcon({ move }: { move: MoveId }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[move]}
    </svg>
  );
}
