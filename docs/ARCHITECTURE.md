# Architecture — Sahiwal Public Library

## Overview

A zero-dependency static web app. Two pages share one data layer
(`js/store.js`): the landing page reads it, the app reads and writes
it. State lives in `localStorage` under the key `sahiwal-library-v1`;
with no stored state, the seed data is used.

## Data model

### Book

| Field | Meaning |
|---|---|
| `id` | `b01` … `b24` |
| `title`, `author`, `year` | Catalogue details |
| `category` | One of the six shelves |
| `copies` | Physical copies in the library |

### Member

| Field | Meaning |
|---|---|
| `id` | `LIB-1001` onwards |
| `name`, `phone` | Contact details |
| `joined` | ISO date the member registered |

### Loan

| Field | Meaning |
|---|---|
| `id` | `L-01` onwards |
| `bookId`, `memberId` | What and who |
| `issued` | ISO date the book went out |
| `due` | `issued + 14 days` |
| `returned` | ISO date, or `null` while the book is out |
| `finePaid` | Rs actually collected on return (0 while out) |

## Rules (in `js/store.js`, all unit tested)

- **Loan period:** 14 days (`LOAN_DAYS`).
- **Fine:** Rs 20 per day past the due date (`FINE_PER_DAY`),
  charged on the due date + 1 onward. No fine on the due date itself.
- **Availability:** `copies − active loans for that book`.
- **Member limit:** at most 3 books out per member
  (`MAX_LOANS_PER_MEMBER`).
- **Issue** refuses unknown books/members, books with no copies
  left, and members at their limit. It returns `{ ok, loan }` or
  `{ ok, error }` — the UI shows the error, never a silent failure.
- **Return** stamps the return date and records the fine at that
  moment; returning twice is refused.

## Stats

`libraryStats(state, asOf)` derives everything the landing page and
the dashboard show — titles, copies, on the shelf, issued, overdue,
members, fines collected, fines outstanding — from the same seed
data, so the two pages can never disagree. `categoryStats` does the
same per shelf. As-of dates are plain `YYYY-MM-DD` strings compared
in UTC, so the maths is identical in the browser and in Node tests.
"Today" itself (`todayISO()`) is the reader's local calendar date,
not the UTC date — in Pakistan the UTC date is still yesterday for
the first five hours of the morning.

## Files

- `index.html` — landing page. All copy and numbers are in the HTML;
  `js/landing.js` only recomputes the numbers from the store and
  animates the counters.
- `app.html` + `js/app.js` — catalogue table, issue form, loans-out
  and returns tables, members table, add-book / add-member forms.
  Every render re-reads the store and re-saves to `localStorage`.
  "Reset demo data" asks twice on the button itself (no native
  confirm dialog) and re-reads the state from storage afterwards,
  so a reset always restores the exact seed.
- `js/common.js` — sticky nav, scroll progress, one-shot
  IntersectionObserver reveals, animated counters, toast.
- `css/main.css` — one deep-green accent on warm paper; serif
  display type; motion is transform/opacity only and respects
  `prefers-reduced-motion`.
- `test/logic.test.js` — 25 tests (`node --test`), covering dates
  (including local-date stamping), fines, availability, issue/return,
  lookups, search, stats, pluralisation and the reset round-trip.

## Conventions

- No external dependencies, no build step, no hotlinked images —
  every photo is local in `assets/`.
- Dates are ISO strings; money is integer rupees.
- Commit messages are short, human and plain-worded.
