# Rust Bucket Rising — Discord setup guide

*Written Dec 2026 from Discord's own community and game-developer guides plus what established
tabletop playtest servers do. Menu names in Discord change often; if a setting is not where this
says, search Server Settings for the feature name. Sources are at the bottom.*

## Status (applied Dec 29, 2026)

The layout, roles, safety settings, AutoMod rules, welcome post, welcome screen, rules screening
and onboarding question below were applied to the live server by a temporary setup bot. Differences
from the plan: the original `#playtesting` channel was renamed `#find-a-game` (history kept), and
voice channels sit in their own TABLES category. Still manual: two-factor on the owner account,
assigning the Designer role, the permanent invite link, and the first scheduled game night.

## The one question first

Discord's own advice is to decide what you want people to **do** in the server before adding
anything. For this server, in order:

1. Play the game online with each other.
2. Tell you what happened (feedback, bugs, confusing rules).
3. Hear what changed because of it.

Everything below serves those three. Anything that doesn't can wait.

## Channel layout — start lean

Discord's guidance: more channels is not better, adding later is easier than removing, and four
to five per category is the comfortable limit. An empty channel makes a small server look dead,
so start with this and add only when a topic keeps crowding another channel.

**START HERE** (read-only for members)
- `#welcome-and-rules` — what the game is, how to play online, the rules of the server
- `#announcements` — new builds, rule changes, scheduled play sessions
- `#changelog` — one post per balance or rules change, with the reason

**PLAY**
- `#find-a-game` — "anyone up for a 3-player in 20 minutes?"
- `#general` — everything else
- `Table 1`, `Table 2` (voice) — for talking while playing the web app

**FEEDBACK**
- `#playtest-reports` (forum channel) — one post per game played
- `#bugs` (forum channel) — one post per bug
- `#rules-questions` — quick questions; the answers show you where the rulebook is unclear

**WORKSHOP** (optional, add when people ask for it)
- `#design-talk` — card ideas, captain ideas, balance arguments

**STAFF** (private)
- `#mod-log` — AutoMod alerts and notes; needed once you have a second moderator

Leave out for now: introductions, off-topic, memes, media, separate channels per captain or per
card tier. Each is fine later if `#general` gets crowded by that topic.

## Forum channels for feedback

A forum channel makes each report its own thread with a title and tags, so reports don't scroll
away in chat and you can mark what you've handled. Keep bugs separate from playtest reports: they
need different information and different follow-up.

Forum channels were once limited to servers with Community enabled; Discord has since said they
are available to all servers. If "Forum" isn't offered when you create a channel, enable
Community first (see below).

**Settings for both forums**
- Require at least one tag on every post.
- Set "hide after inactivity" to the longest option. A quiet bug report is not a fixed bug.
- Put the template (below) in the forum's Post Guidelines so it shows when someone starts a post.

**`#playtest-reports` tags**
- Members pick: `2 players`, `3 players`, `4 players`, `online`, `physical kit`, `first game`
- You apply: `read`, `led to a change`

**`#bugs` tags**
- Members pick: `gameplay`, `display`, `multiplayer / connection`, `card text`
- You apply: `confirmed`, `fixed`, `not a bug`, `needs info`

`not a bug` matters for this game: the Dec 2026 fresh-eyes playtests reported installs and hazard
delivery as broken when the engine was fine and the interface was unclear. Those reports are still
valuable, so reply with what was actually happening and treat it as a usability finding.

## Roles

Few roles, each with a purpose.

| Role | Who | Why |
|---|---|---|
| Designer | You | Shows who speaks for the game |
| Moderator | Trusted helpers, later | Needs 2FA (see safety) |
| Playtester | Anyone who has posted one playtest report | Recognition; this is the role to ping for sessions |
| Game Night (opt-in) | Anyone who wants pings | So `@everyone` is never needed |

Let members choose the opt-in role themselves, through Onboarding or the Channels & Roles screen.
Give Playtester by hand when someone posts their first report; that small acknowledgement is one
of the cheapest ways to get a second report.

## Community features — turn on, but keep it simple

Enabling Community (Server Settings → Enable Community) unlocks the welcome screen, onboarding,
announcement channels and rules screening. It is worth enabling now because rules screening and
the welcome screen help from the first member.

- **Rules screening**: new members accept the rules before they can post. Discord advises keeping
  this short; use the five rules below.
- **Welcome screen / Onboarding**: point newcomers at three things only: `#welcome-and-rules`,
  `#find-a-game`, `#playtest-reports`. One optional question: "Want to be pinged for game nights?"
  which assigns the Game Night role.
- **Announcement channel**: make `#announcements` an announcement channel so people in other
  servers can follow it.
- Skip Server Insights, Discovery and anything growth-related until there are enough members for
  the numbers to mean something.

## Safety checklist

Small servers get hit by spam bots and scam DMs as soon as an invite link is public.

- [ ] Turn on two-factor authentication on your own account, then require 2FA for moderator actions.
- [ ] Verification level: Medium (account must be registered on Discord for 5+ minutes). Raise it
      temporarily if a raid starts.
- [ ] Safety Setup: enable DM and spam protection and Raid Protection (availability varies).
- [ ] AutoMod: turn on the spam and mention-spam filters and the default flagged-word list; send
      alerts to `#mod-log`.
- [ ] Explicit media filter: scan media from all members.
- [ ] `@everyone` role: remove "Mention @everyone, @here and all roles", and remove the ability to
      post in the START HERE category.
- [ ] Bots: add none until you need one, and never give a bot Administrator.
- [ ] Invite link: make one permanent link for the sell sheet, BGG page and app, so you can see
      where people come from and revoke it if it gets abused.

## Running playtests

What established tabletop playtest servers have in common, adapted for a one-game server:

- **Schedule sessions; don't wait for them.** A small server rarely has two people online and
  free at once. Post a fixed weekly slot as a Discord Event, ping Game Night, and show up
  yourself. `#find-a-game` handles the rest.
- **Warn about the wake-up.** The free hosting sleeps after about 15 minutes idle and takes
  30–50 seconds to wake. Say so in the welcome post, or first-time players will assume it's
  broken.
- **Make reporting take two minutes.** A short template gets filled in; a long form doesn't.
  The template below is the GenCon playtest log cut down to what a player can answer alone.
- **Ask for specifics, not ratings.** "What was your most useless-feeling card?" produces
  something you can act on. "Rate the game 1–10" doesn't.
- **Close the loop in public.** When a report leads to a change, tag it `led to a change`, reply
  in the thread, and post the change in `#changelog`. People keep reporting when they can see
  reports matter.
- **Watch a game silently sometimes.** Sit in a voice table and don't explain anything. Where
  players get stuck without you is where the rulebook or interface needs work.
- **Say what you're testing.** Pin the current focus in `#find-a-game` ("this month: try the
  Mechanic and Quartermaster"), so feedback lands where you need it.
- **Blind tests are the valuable ones.** A group that learns only from the rulebook, with no
  teaching from you, is the closest thing to a real customer. Tag those `first game` and read
  them first.
- **Trade playtests.** Large design communities such as Break My Game run scheduled sessions
  where designers test each other's games. That is a better source of fresh players than waiting
  for strangers to find the server.

## Ready-to-paste text

### `#welcome-and-rules`

> **Welcome to Rust Bucket Rising**
> *Fly junk. Get famous. Try not to die.*
>
> Rust Bucket Rising is a competitive deck-builder for 2–4 players (45–90 minutes, ages 10+).
> Everyone starts with the same junk-heap ship. You buy upgrades at stations, bolt them onto your
> hull, bank power, and race to 25 Fame while shoving hazards into your rivals' decks.
>
> **Play it free in your browser:** https://rust-bucket-rising-client.onrender.com
> The server naps when nobody is playing. If it sits on "connecting" for up to a minute the
> first time, it's waking up, not broken.
>
> **What to do here**
> 1. Find opponents in #find-a-game
> 2. After a game, post what happened in #playtest-reports (two minutes, there's a template)
> 3. Found something broken? #bugs. Confused by a rule? #rules-questions
>
> The game is in active playtesting. Cards and rules change, and your reports are why.
>
> **Server rules**
> 1. Be decent to each other. Criticise the game as hard as you like, never the person.
> 2. No harassment, hate speech or NSFW content.
> 3. No spam or unsolicited advertising, including by DM.
> 4. Keep feedback in the feedback channels so it doesn't get lost.
> 5. Game content here is unpublished work in progress. Please don't repost card files or
>    rules documents elsewhere without asking.

### `#playtest-reports` post guidelines

> **Title:** date, player count, who won (e.g. "Jan 12 · 3 players · Navigator won")
>
> - **Captains and final Fame:**
> - **Play time** (and teach time, if someone was new):
> - **Favorite card or moment:**
> - **Most useless-feeling card:**
> - **Anything confusing or argued about:**
> - **Did the leader feel catchable near the end?**
> - **One thing you'd change:**

### `#bugs` post guidelines

> **Title:** what went wrong, in one line
>
> - **What you did:**
> - **What you expected:**
> - **What happened instead:**
> - **Online or vs AI? How many players?**
> - **Browser and device:**
> - A screenshot helps a lot. If the game refused an action, include the message it showed.

## Order to do it in

1. Safety checklist (ten minutes, do it before sharing any invite).
2. Enable Community; set rules screening and the welcome screen.
3. Create the categories and channels above; lock START HERE to read-only.
4. Create the two forum channels with tags and post guidelines.
5. Paste the welcome post; create the four roles.
6. Make the permanent invite link; add it to the sell sheet and BGG listing.
7. Schedule the first game night as an Event before inviting anyone, so the first visitor sees
   something happening.

## Sources

- Discord, "Best practices for starting a great community": https://discord.com/blog/best-practices-for-starting-a-great-community-on-discord
- Discord, "The Game Developer Playbook, part one: getting started on Discord": https://discord.com/blog/the-game-developer-playbook-part-one-getting-started-on-discord
- Discord, "How to create a community for your game": https://docs.discord.com/developers/game-development/how-to-create-a-community-for-your-game
- Discord, "Onboarding new members": https://discord.com/community/onboarding-new-members
- Discord, "Securing your server": https://discord.com/community/securing-your-server
- Discord, "Four steps to a super safe server": https://discord.com/safety/360043653152-four-steps-to-a-super-safe-server
- Discord, "Forum channels: space for organized conversation": https://discord.com/blog/forum-channels-space-for-organized-conversation
- Discord support, "What are Forum Channels?": https://support.discord.com/hc/en-us/articles/6208479917079
- Bugnet, "How to set up a Discord forum channel for game bug reports": https://bugnet.io/blog/how-to-set-up-a-discord-forum-channel-for-game-bug-reports
- Break My Game (tabletop playtesting server): https://discord.com/servers/break-my-game-491935846094864395
