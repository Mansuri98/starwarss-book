# Lacquer

Turns an image or a sentence into video. Pick a camera move, watch it live in 3D, then generate with Alibaba HappyWan through OpenRouter. Videos and prompts are saved per person in Supabase.

## Try it now

```
npm install
npm run dev
```

With no keys it runs in **draft mode**: it films the 3D preview of your camera move and keeps the file in your browser. Free, no account, no AI model.

## Turn on real generation

1. **Supabase.** Create a project, open the SQL editor and run `supabase/migrations/0001_init.sql`. It creates the table, the spending check and two private file buckets.
2. **OpenRouter.** Create an API key, add credits and set a credit limit on the key.
3. **Keys.** Copy `.env.example` to `.env.local` and fill it in. Put your own email in `ALLOWED_EMAILS`, otherwise nobody can generate.
4. **Vercel.** Import the repository, set **Root Directory** to `motion-studio` and add the same variables.
5. **Sign in links.** In Supabase, Authentication, URL Configuration: set Site URL to your Vercel address and add `https://your-address/auth/callback` and `http://localhost:3000/auth/callback` as redirect URLs. For more than a few emails an hour, add your own SMTP server there.

## How spending is protected

- The OpenRouter key and the Supabase secret key stay on the server.
- Only emails in `ALLOWED_EMAILS` can generate.
- Each person has a daily limit (`DAILY_LIMIT_USD`) and at most two videos rendering at once. Both are checked in one locked database step.
- A repeated request with the same id never starts a second video.
- Deleting a video removes its files and prompt, but its cost still counts for that day.

Prices shown before generating are OpenRouter list prices in `lib/pricing.ts`. Update them if you change the model. The real cost is saved with each video.

## Good to know

- Rendering continues if you close the page. The video is collected the next time you open the studio.
- Supabase's free plan caps file size. If a video is too large, the studio links to OpenRouter's copy and shows when that link expires.
- The copy step can take a while for long 1080p clips, so the poll route asks Vercel for up to 300 seconds.

## Where things are

| Path | What |
|---|---|
| `lib/moves.ts` | Camera moves: the 3D preview and the words sent to the model |
| `lib/scene.ts` | The 3D stage and the draft recorder |
| `lib/server/` | OpenRouter, Supabase and the video lifecycle |
| `components/` | The interface |

`npm test` runs the unit tests, `npm run typecheck` checks types.
