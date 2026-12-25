# Motion graphics

Glossy 3D title intro, rendered on your own computer. No accounts, no keys, no cost per video.

## On Windows

1. Install Node.js (LTS) from nodejs.org.
2. Open this folder in File Explorer, type `cmd` in the address bar and press Enter.
3. Run `npm install` once.
4. Run `npm run studio` to preview and scrub, `npm run reel` for vertical (1080x1920) or `npm run wide` for landscape (1920x1080).

Videos land in the `out` folder. The first render also downloads a small browser.

## Change it

- Words and timing: `src/timing.ts`. Latin capital letters work best. Arabic is not supported yet, because its letters need to join.
- Colours, light and camera: `src/Title.tsx`.
- Letter shape: `src/inflate.ts`.
- Sound: `scripts/sound.ts` makes it from scratch, in time with the landings.

Rendering uses Remotion, free for individuals and teams of up to three. The Alexandria font is under the Open Font License.
