# Ask Once

A CRM for small service companies where the owner answers every question.

It has customers, leads, deals, tasks and notes, like every CRM. The special part is "answer once": the owner plays last week like a video and sees which questions came again and again. The owner says the answer once. From then on the team gets a clear yes on the phone, with proof. A yes to a discount goes straight into the deal and changes its price. Only the hard questions still reach the owner.

Try it: https://ask-once-jade.vercel.app (no login needed)

[![Watch the video](docs/pictures/video.png)](https://ask-once-jade.vercel.app/ask-once.mp4)

[Watch the video](https://ask-once-jade.vercel.app/ask-once.mp4) (two and a half minutes, with voice). It shows the live app.

All companies, names and numbers in the demo are invented examples.

## What is inside

- **Customers and leads:** add, change, search and archive. Phone, email, address and notes. Bring in a CSV file and download the list.
- **Deals:** a board from "New" to "Won" or "Lost". Drag a deal to move it. A deal that is quiet for too long says so.
- **Tasks:** with a time, a person and a customer. The app reminds the owner while it is open. The team sees and finishes its tasks on the phone.
- **Questions and rules:** the week as a video, rules from the owner's own words, and a test on an older week.

- **Your own company:** sign in with Google and get a private company with your own customers and your own team.
- **Email:** connect your Gmail. An answer goes to the customer as a real email, but only when the owner presses send. The app cannot read your mail.

![The deals board. The deal with Ruth has a new price by the rule](docs/pictures/deals.png)

## How "answer once" works

1. The owner plays last week and sees the questions that came again and again.
2. The owner answers one of them once. The app reads the answer, makes a clear rule and shows every part of it. Nothing is on before the owner says so.
3. The same week plays again with the rule. Then an older week plays that the rule never saw, to see if the rule is really good.
4. The team asks on the phone. Inside the limit the answer is "Yes, you can." with the rule as proof. Outside the limit the question goes to the owner.
5. If the customer has one open deal, the question belongs to it. The deal shows the new price and why: "10% off, by your rule".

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

This makes `.vercel/output`. `vercel deploy --prebuilt --prod` puts it online. The project needs `DATABASE_URL`. The server prepares and updates the database when it starts.

## Settings

Copy `.env.example` to `.env` if you want to change something.

- `DATABASE_URL`: your own Postgres. Empty: a built-in Postgres in `apps/api/data`.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `SECRET_KEY` (32 random bytes in base64): sign-in with Google and sending with Gmail. Empty: only the example companies.
- `PUBLIC_URL`: the address of the web app. Google sends people back to `/google` there.
- `GEMINI_API_KEY`: a language model reads the owner's words. Empty: plain code reads them.
