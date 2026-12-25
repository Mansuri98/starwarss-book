import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer(process.env.REMOTION_GL === "swangle" ? "swangle" : "angle");
Config.setCrf(15);
Config.setVideoImageFormat("png");
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
