import type { StartFrame } from "./image";
import type { Project, Shot } from "./types";

export type Backend = {
  kind: "live" | "draft";
  list(): Promise<Project[]>;
  /** The id is chosen by the caller, so a retry never starts a second video. */
  create(id: string, shot: Shot, image: StartFrame | null): Promise<Project>;
  refresh(id: string): Promise<Project>;
  remove(id: string): Promise<void>;
};
