# Motion graphics

Glossy 3D title intro, rendered on your own computer. No accounts, no keys, no cost per video.

## On Windows

1. Install Node.js (LTS) from nodejs.org.
2. Open this folder in File Explorer, type `cmd` in the address bar and press Enter.
3. Run `npm install` once.
4. Run `npm run studio` to preview and scrub. To make a video, run `npm run video MansuriReel`, `npm run video MansuriWide`, `npm run video FloomiReel` or `npm run video FloomiWide`. The Sip Society intro is `npm run video SipSocietyReel` or `npm run video SipSocietyWide`.

Videos land in the `out` folder. The first render also downloads a small browser.

## Change it

- Words and timing: `src/timing.ts`. Add a title there and it gets its own vertical and wide video. Latin capital letters work best. Arabic is not supported yet, because its letters need to join.
- Colours: `src/themes.ts`. In the cafe look, every O becomes a cup of coffee.
- Light and camera: `src/Title.tsx`.
- Letter shape: `src/inflate.ts`.
- Sip Society has its own scene in `src/sip`.
- Sound: `scripts/sound.ts` makes it from scratch, in time with the landings.

Rendering uses Remotion, free for individuals and teams of up to three. The Alexandria and Gloock fonts are under the Open Font License.
