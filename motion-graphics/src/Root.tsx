import { Composition } from "remotion";
import { FPS, SECONDS, TITLES } from "./timing";
import { Title } from "./Title";

const base = { component: Title, fps: FPS, durationInFrames: Math.round(FPS * SECONDS) };

export const Root = () => (
  <>
    {Object.entries(TITLES).flatMap(([name, { reel, wide, tagline, theme }]) => [
      <Composition key={`${name}Reel`} id={`${name}Reel`} {...base} width={1080} height={1920} defaultProps={{ name, lines: reel, tagline, theme }} />,
      <Composition key={`${name}Wide`} id={`${name}Wide`} {...base} width={1920} height={1080} defaultProps={{ name, lines: wide, tagline, theme }} />,
    ])}
  </>
);
