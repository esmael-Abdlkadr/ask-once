# Ask Once

A CRM for small service companies where the owner answers every question.

The owner plays last week like a video and sees which questions came again and again. The owner says the answer once. From then on the team gets a clear yes on the phone, with proof. Only the hard questions still reach the owner.

Try it: https://ask-once-jade.vercel.app (no login needed)

[![Watch the video](docs/pictures/video.png)](https://ask-once-jade.vercel.app/ask-once.mp4)

[Watch the video](https://ask-once-jade.vercel.app/ask-once.mp4) (2 minutes, with voice). It shows the live app.

All companies, names and numbers in the app are invented examples.

## How it works

1. The owner plays last week and sees the questions that came again and again.
2. The owner answers one of them once. The app reads the answer, makes a clear rule and shows every part of it. Nothing is on before the owner says so.
3. The same week plays again with the rule. Then an older week plays that the rule never saw, to see if the rule is really good.
4. The team asks on the phone. Inside the limit the answer is "Yes, you can." with the rule as proof. Outside the limit the question goes to the owner.

![The phone app for the team and for the owner](docs/pictures/phones.png)

To try the phone app in the browser, open **Team** in the web app and click a code.

## Start

You need Node 26 and pnpm. On a Mac, double-click `start.command`. Or:

```bash
pnpm install
```

```bash
pnpm dev
```

Then open http://localhost:5500. No database setup is needed.

The phone app:

```bash
pnpm --filter @ask-once/phone ios
```

Open **Team** in the web app and type one of the codes in the phone app.

## Parts

| Folder              | What it does                                                                      |
| ------------------- | --------------------------------------------------------------------------------- |
| `packages/engine`   | Decides yes, no or "ask". Replays a week with rules. No AI, no clock, no database |
| `packages/contract` | Data shapes and shared texts for server, web and phone                            |
| `packages/examples` | Three invented companies                                                          |
| `packages/silk`     | Draws the waves                                                                   |
| `apps/api`          | Server: NestJS, Drizzle, Postgres                                                 |
| `apps/web`          | Owner's web app: React                                                            |
| `apps/phone`        | Phone app for the team and the owner: Expo                                        |

The reasons behind the main choices are in [docs/decisions.md](docs/decisions.md).

## Checks

```bash
pnpm typecheck
```

```bash
pnpm lint
```

```bash
pnpm test
```

```bash
pnpm test:e2e
```

## Online

```bash
pnpm build:online
```

This makes `.vercel/output`. `vercel deploy --prebuilt --prod` puts it online. The project needs `DATABASE_URL`, and `pnpm db:migrate` prepares the database.

## Settings

Copy `.env.example` to `.env` if you want to change something.

- `DATABASE_URL`: your own Postgres. Empty: a built-in Postgres in `apps/api/data`.
- `GEMINI_API_KEY`: a language model reads the owner's words. Empty: plain code reads them.
