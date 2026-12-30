# Soundshare

Upload a track, share one link, and get comments pinned to the exact second.

- **Create a project** from an MP3, WAV, AAC or M4A file of up to 300 MB.
- **Add versions** as the mix progresses. Each keeps its own comments, and switching
  between them keeps your place so you can compare.
- **Share** one private link per project. Anyone who has it can listen without an account.
- **Keep listening** while you browse: the player stays docked at the bottom of every page.
- **Comment** at a moment in the audio, and reply in threads. This needs an account.
- **Settle it**: edit your comments and mark threads as done, which tucks them away.
- **Download** the original files. Owners always can; listeners if the owner allows it.
- **Delete** all projects, or the whole account, from the settings.
- **Sign in** with Google, a 6-digit code by email, or a link by email. Sessions last 30 days.

Built with Next.js, Better Auth, Prisma, Postgres, Vercel Blob, Tailwind and shadcn/ui.

## Run it locally

You need Node 22+, pnpm and Docker (or any Postgres).

```bash
cp .env.example .env    # then set BETTER_AUTH_SECRET
docker compose up -d
pnpm install
pnpm prisma migrate dev
pnpm dev
```

Nothing else is required. Without a Resend key, sign-in codes and links are
printed in the terminal. Without a Blob store, audio is kept in `./.data`.

`pnpm test`, `pnpm typecheck` and `pnpm lint` check the code.

## Deploy to Vercel

1. Import the repository in Vercel.
2. In the project's **Storage** tab, add **Prisma Postgres** and a **Blob** store
   with **private** access. Both set their own environment variables.
3. Add the remaining variables:

   | Variable | Value |
   | --- | --- |
   | `BETTER_AUTH_SECRET` | Output of `openssl rand -base64 32` |
   | `RESEND_API_KEY`, `EMAIL_FROM` | From [Resend](https://resend.com), using a domain you've verified there |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From [Google Cloud](https://console.cloud.google.com/apis/credentials), as an OAuth client for a web application |
   | `BETTER_AUTH_URL` | Only with a custom domain, e.g. `https://soundshare.example` |

4. In the Google client, add `https://<your domain>/api/auth/callback/google` as
   an authorized redirect URI. For local use, also add
   `http://localhost:3000/api/auth/callback/google`.
5. Open the project's connection to the database in Vercel and turn on
   **Create Preview Database**. Migrations run as part of each build, previews
   included, and this gives every preview branch its own empty database. Without
   it, previews use and migrate the production database.
6. Deploy. If you deployed before adding the database, redeploy so the build
   picks up the new variables.

## How it fits together

| Where | What |
| --- | --- |
| `src/server` | Auth, database, storage, email and server actions. Permission checks live here. |
| `src/components/stage` | The waveform and the comment threads beneath it |
| `src/app/(app)` | Pages with the sidebar: projects, settings and the shared project page |
| `src/app/(app)/p/[slug]` | The shared project page |
| `src/app/api` | Uploads, audio playback and Better Auth |

Browsers upload straight to Blob with a short-lived URL, because Vercel limits
request bodies to 4.5 MB. Playback goes through `/api/projects/[slug]/versions/[id]/audio`,
which redirects to a temporary URL so the stored file is never public.
