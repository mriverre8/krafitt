_Last updated: 26 December 2026_

Krafitt is a public-source personal project, maintained by one individual
developer ([@mriverre8](https://github.com/mriverre8)). This page says exactly
what the app stores about you, why it stores it, and how to get rid of it.

If anything here is unclear, write to
[krafitt@gmail.com](mailto:krafitt@gmail.com).

## What Krafitt stores

**Your account.** Your name, your username, your email address and, if you sign
up with one, your password — only as a one-way hash, never in readable form. If
you add a profile picture, that is stored too.

**Your Google or GitHub sign-in.** If you use either of them, Krafitt receives
your name, email and picture from it, and stores the identifier of your account
there and the access tokens it hands over. Your username is made from your
email.

**Your sessions.** When you sign in, Krafitt records a session token, when it
expires, and the IP address and browser user agent of the request that created
it. This is how the app knows the next request is still you.

**Your training.** Every routine you write and everything inside it: week
count, day names, exercise names, prescribed sets, rep ranges, techniques,
drop and rest-pause sets — plus the weight and reps you log for each set, and
when you logged them.

**Your links to other people.** Who you follow and who follows you, which
routines and workouts you have made public, who is a member of a routine, and
the requests still waiting for an answer.

**Your preferences.** Theme and language. These live in cookies in your own
browser, not in the database. See the [cookie policy](/legal/cookies).

## What Krafitt does not store

No date of birth, no body weight, no height, no health or medical data, no
photos other than your profile picture, no location, no phone number, no payment
details. There is no analytics, no advertising, no tracking pixel and no
third-party script of any kind on this site. Nothing you enter is sold, rented or
shared for marketing.

## Why it is stored

Your account and session data exist to sign you in and keep you signed in.
Your training data exists because showing you what you lifted last week is the
entire point of the app. Profiles, followers and shared routines exist so that
you can show your training to other people. There is no other purpose.

Under the GDPR the legal basis is the performance of the contract between you
and Krafitt — you asked for an account so the app could hold your training
log, and it cannot do that without keeping it.

## Where it is stored

In a PostgreSQL database hosted on infrastructure inside the European Economic
Area. Traffic to and from the app is encrypted in transit (HTTPS).

## Who else sees it

Seeing any of this takes a Krafitt account. Nothing of yours is shown to anyone
who is not signed in.

**Anyone with an account** can see your profile:

- your name, your username and your picture;
- who you follow and who follows you;
- your training year: which days you trained and how many sets you logged each
  day, without exercises, weights or reps. For now this cannot be hidden;
- the routines and workouts you make public. The plan can be read, and a copy of
  it saved; your logs cannot be seen. Everything starts out private: only what
  you publish is public, and you can make it private again whenever you like.

**The members of a routine**, who are the people you invite and who accept, see
that routine even while it is private, and your history in it too: the weights,
the reps and when you trained. Someone who sends you a routine and asks to join
your copy is a member of it too, if you accept: the request says so before you
answer. You can remove them whenever you like.

**Anyone with an account** can also find you by typing your name or your username,
or a part of either, to invite you to a routine or send you one, and sees your
name, your username and your picture. You cannot be looked up by your email, and the app does not
show it to anyone, but if you signed in with Google or GitHub your username comes
from what is before the @, and that is seen. You can change it in Settings.

**Copies do not come back.** If someone saves a copy of a routine of yours, or
accepts one you send them, that copy is theirs: it holds the plan, never your
logs, and it stays in their account even if you delete the original or make it
private.

The hosting and database providers process the data on Krafitt's behalf and under
contract, and are not permitted to use it for anything else. If you sign in with
Google or GitHub, that service knows you signed in to Krafitt, and what it does
with that is governed by its own policy.

## How long it is kept

Account and training data are kept for as long as your account exists.
Sessions expire on their own and are removed. Deleting your account deletes
your routines, workouts, exercises, sets, logs, followers and follows with it —
the database cascades the deletion. All that is left are the copies of your plans
that other people have saved as their own.

## Your rights

You can ask for a copy of your data, ask for it to be corrected, or ask for
the account and everything in it to be deleted. You can also object to the
processing or ask for it to be restricted, and you can complain to your
national data protection authority.

To exercise any of these, email
[krafitt@gmail.com](mailto:krafitt@gmail.com). Requests are answered within 30
days.

## Children

Krafitt is not aimed at children under 16 and should not be used by them
without the consent of a parent or guardian.

## Changes to this policy

If this policy changes, the date at the top changes with it. Substantial
changes will be announced in the app before they take effect.
