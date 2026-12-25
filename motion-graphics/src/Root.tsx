import { Composition } from "remotion";
import { FPS, SECONDS, TITLE } from "./timing";
import { Title } from "./Title";

const base = { component: Title, fps: FPS, durationInFrames: Math.round(FPS * SECONDS) };

export const Root = () => (
  <>
    <Composition id="Reel" {...base} width={1080} height={1920} defaultProps={{ lines: TITLE.reel, tagline: TITLE.tagline }} />
    <Composition id="Wide" {...base} width={1920} height={1080} defaultProps={{ lines: TITLE.wide, tagline: TITLE.tagline }} />
  </>
);
