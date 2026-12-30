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
- **Delete** single projects from their page or the list. The settings delete all of them, or the whole account.
- **See your storage**: the settings show how much space your files take up.
- **Sign in** with Google, a 6-digit code by email, or a link by email. Sessions last 30 days.

**Soundshare is free to self-host.** It is open source under the [MIT license](LICENSE),
with no paid tier and no limits on projects or people. You only pay for whatever
hosting you choose. See [Self-hosting](#self-hosting).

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

## Self-hosting

Run your own copy in one of two ways. Both need a [Resend](https://resend.com)
account for sign-in emails; Google sign-in is optional.

- [**Vercel**](#on-vercel): no server to look after.
- [**Your own server**](#on-your-own-server): audio stays on your disk.

### On Vercel

1. Fork this repository and import the fork in Vercel.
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
   picks up the new variables. The same goes for changing the domain.

### On your own server

You need Node 22+, pnpm, a Postgres database and a domain with HTTPS.

1. Get the code and create the settings file:

   ```bash
   git clone https://github.com/maakle/soundshare.git && cd soundshare
   cp .env.example .env
   ```

2. Fill in `.env`:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Your Postgres database |
   | `BETTER_AUTH_SECRET` | Output of `openssl rand -base64 32` |
   | `BETTER_AUTH_URL` | The address people will open, e.g. `https://soundshare.example` |
   | `RESEND_API_KEY`, `EMAIL_FROM` | From Resend, using a domain you've verified there. Without them, sign-in codes only appear in the server's log. |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional, set up as in step 4 above |

   Leave `BLOB_READ_WRITE_TOKEN` empty to keep audio in `./.data`.

   `docker compose up -d` starts a Postgres that matches the example
   `DATABASE_URL`. Its password is public, so change it in both files first.

3. Install, prepare the database, build and start:

   ```bash
   pnpm install
   pnpm prisma migrate deploy
   pnpm build
   pnpm start
   ```

   It listens on port 3000. Use systemd, pm2 or similar to keep it running.

4. Put a reverse proxy with HTTPS in front. With [Caddy](https://caddyserver.com)
   this is the whole configuration:

   ```
   soundshare.example {
     reverse_proxy localhost:3000
   }
   ```

   With nginx, also set `client_max_body_size 300m` and pass on the `Host`,
   `X-Forwarded-For` and `X-Forwarded-Proto` headers.

Back up the database and the `.data` folder together. To update, run `git pull`
and repeat step 3.

## How it fits together

| Where | What |
| --- | --- |
| `src/server` | Auth, database, storage, email and server actions. Permission checks live here. |
| `src/components/stage` | The waveform and the comment threads beneath it |
| `src/app/(site)` | Landing page and sign-in |
| `src/app/(app)` | Pages with the sidebar: projects, settings and the shared project page |
| `src/app/(app)/p/[slug]` | The shared project page |
| `src/app/api` | Uploads, audio playback and Better Auth |

Browsers upload straight to Blob with a short-lived URL, because Vercel limits
request bodies to 4.5 MB. Playback goes through `/api/projects/[slug]/versions/[id]/audio`,
which redirects to a temporary URL so the stored file is never public.
