# Sahiwal Public Library — library-management-system

A working library management system for **Sahiwal Public Library**, a public
library near Civil Lines, Sahiwal, Punjab, Pakistan. Browse the shelves,
issue and return books, keep the members straight and watch the fines —
all in the browser, with no server and no dependencies.

**Live demo:** https://zarghamullahshah.github.io/library-management-system/

## What it does

- **Landing page** (`index.html`) — the library's shelves, how borrowing works,
  and the week's featured books, with live numbers from the catalogue.
- **Library app** (`app.html`) — the desk tool:
  - Searchable catalogue of 24 titles (61 copies) across six shelves:
    Fiction, Non-fiction, Children, Urdu literature, CSS exam prep,
    Islamic studies — every book shown with a miniature cover in its
    shelf colour, title and author on the cover.
  - Issue a book to a member — 3 books per member, 14 days per loan,
    due date stamped automatically.
  - Return a book — late returns are charged **Rs 20 a day**, collected
    at the desk.
  - Dashboard KPIs: books on the shelf, books out, overdue, members,
    fines collected, fines outstanding.
  - Register members (LIB-1001 onwards) and add books to the catalogue.
  - Everything persists in `localStorage`; "Reset demo data" restores
    the original seed data.

## Seed data

12 members, 8 books out, 3 of them overdue on 1 December 2026
(Rs 300 in fines outstanding), and Rs 100 in fines already collected
from two late returns. Every number on the landing page comes from
this seed data — nothing is invented.

## Run it

Open `index.html` in any browser, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Test it

```sh
node --test test/logic.test.js test/app-flows.test.js
```

36 tests cover issue/return, due dates, fines, availability, lookups,
search, the library stats, book covers, overdue wording, and the
Add-a-book / Register-a-member flows end to end (the second file
drives the real form handlers against a small DOM stub).

## Structure

```
library-management-system/
├── index.html            # landing page
├── app.html              # library app
├── css/main.css          # one accent (deep green) on warm paper
├── js/
│   ├── store.js          # seed data + all loan/fine logic (browser + Node)
│   ├── common.js         # nav, scroll progress, reveals, counters
│   ├── landing.js        # landing stats from the store
│   └── app.js            # catalogue, issue/return, members UI
├── test/logic.test.js    # node --test test/logic.test.js
├── test/app-flows.test.js # form flows against a DOM stub
├── docs/ARCHITECTURE.md
├── assets/               # local photos (Pexels, see CREDITS.md)
├── README.md
└── CHANGELOG.md
```

## Rules of the library

- Membership is free. Bring your CNIC to join.
- 3 books at a time, 14 days per loan.
- Late returns cost Rs 20 a day. The fine goes to new books.

## Licence

MIT. Photos are Pexels free stock photos — see `assets/CREDITS.md`.
