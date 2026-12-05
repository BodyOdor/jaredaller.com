# Bethania Ward Sunday School

A phone-friendly schedule for Sunday School teachers. Sign in with an email link, see your Sundays, ask a sub, and — if you are an admin — build the schedule.

This folder is the Vite app. The parent repository publishes it at [https://jaredaller.com/sundayschool/](https://jaredaller.com/sundayschool/). GitHub Pages, the `jaredaller.com` DNS records, and the Supabase URL allow list are in the [repository README](../README.md).

The app talks to the existing Supabase project from the browser. It does not need its own server, and it does not change the database schema.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173/sundayschool/

`npm test` checks dates, the sub text, the schedule rules, and the magic-link return URL. `npm run build` typechecks and writes `dist/` with assets under `/sundayschool/`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public publishable key (or the legacy anon key) |

If those are not set, the app uses the Bethania project defaults in `src/lib/supabase.ts`. Copy `.env.example` to `.env.local` only when you want to point somewhere else.

The key in the app is public by design. Row level security decides what a signed-in teacher can read or change. Do not put the service role key in this project.

The legacy anon key, if a tool rejects the publishable key:

`eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyanN6cWF2amtlcGJkaGF3c21rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MzM5NjEsImV4cCI6MjExMjAwOTk2MX0.g4oML7chLQqox2olQN3OvijQG3XkETHJsFSB96uUOI8`

### Look around without signing in

Open http://localhost:5173/sundayschool/?preview=1

That sample schedule stays in the browser. It does not read or write the real database, and it does not send a sign-in email. `/?preview=empty` shows the same screens before any Sundays or subs have been added.

## Sign-in

Teachers sign in with `signInWithOtp`. The app sets `shouldCreateUser: false`, so it will not create accounts.

`emailRedirectTo` is `https://jaredaller.com/sundayschool/` on the public site. On localhost or `127.0.0.1` it is the dev origin plus `/sundayschool/`, so a local link returns to the app rather than the site root.

Before a teacher can receive a link:

1. Add them under **Manage → Teachers**, using the email they will type on the sign-in screen.
2. Invite that same email in the Supabase dashboard (**Authentication → Users → Invite**). The database links the new account to the teacher row by email.

In **Authentication → URL Configuration**, set the Site URL to `https://jaredaller.com/sundayschool/` and add redirect URLs for `https://jaredaller.com/sundayschool/**` and `http://localhost:5173/**` (or the port Vite prints). Magic links only return to URLs on that list.

Dates are shown in America/New_York, in plain language (“This Sunday”, “December 6”).

## What teachers see

- **My Sundays** — upcoming Sundays for the signed-in teacher, with the class, co-teachers, and status.
- **I’ll be away** — marks that Sunday absent and opens the sub list. Active subs have one-tap Call and Text links. The text is prefilled: “Hi &lt;name&gt;, could you sub for my &lt;class&gt; class on Sunday, &lt;date&gt;? Thanks! - &lt;teacher&gt;”. Saving a name (and an optional phone) marks the Sunday covered. **I’ll be there** undoes it.
- **Full schedule** — every class on upcoming Sundays. A class marked away with no sub is highlighted.
- **Manage** (admins only) — add or edit one Sunday, add every Sunday in a stretch and choose the teachers, manage subs and teachers, and see the gaps.

An empty assignments table and an empty subs table are normal. The screens explain that nothing has been added yet.

Sections use the URL hash (`#everyone`, `#manage`, `#away/…`). A refresh of `/sundayschool/` keeps the hash. A path under `/sundayschool/` that is not a real file is recovered by the site’s `404.html`, then this app’s `index.html` puts the original path back before React starts.
