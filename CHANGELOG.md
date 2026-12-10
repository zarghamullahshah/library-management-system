# Changelog

All notable changes to Sahiwal Public Library's library-management-system.

## [Unreleased]

- The app nav stays usable on a phone (2026-12-11): below 860px it
  used to hide every plain link, so Issue, Catalogue, Loans,
  Members, Add a book and Register a member were reachable only by
  scrolling. The links now wrap onto a second row that scrolls
  sideways, and the small buttons are 40px tall instead of ~28px.
- The reading-room band shows its own photo, and the footers carry
  contact details (2026-12-09): the band reused the hero photo, so
  the same image appeared twice on the landing. The band now uses
  the reading-room photo, and the Visit section shows three large
  CSS book covers instead of a second photo — no image repeats. Both
  footers list a tappable phone (0321-5550145) and email.

- Hero numbers are honest now (2026-12-07): the landing claimed
  "12 members borrowing" (the total membership — only 8 members
  actually have books out) and the overdue line still read "3 books
  overdue · Rs 300" from 1 Dec while the seed on 7 Dec gives 5
  overdue / Rs 820. The stats now carry a distinct-borrowing count
  the landing reads, and the fallbacks on the landing and in the app
  match the seed. Pinned by a test that reads both pages.
- Fixed "Reset demo data": it now asks twice on the button itself
  (no native confirm dialog, which some browsers leave unanswerable)
  and re-reads the state from storage after the reset, so a reset
  restores the exact seed — verified by a new round-trip test.
- Dates now use the reader's local calendar date (Asia/Karachi):
  `todayISO()` no longer stamps the previous day during the first
  five hours of the morning, when UTC is still yesterday. Date
  arithmetic stays on UTC midnights, so the maths is unchanged.
- Overdue lines now say "1 day overdue" instead of "1 days overdue".
- Real logo: `assets/logo.svg` (open book) replaces the clipped "SP"
  tile on both pages; the nav pill contrast is fixed (the generic
  nav-link rule had outranked `.btn-dark`).
- Icons throughout: inline-SVG `.ic` set on the nav, hero stats,
  how-it-works steps, app KPIs, sections and buttons.
- App nav now reaches every section (Issue, Catalogue, Loans out,
  Members, Add a book, Register a member); the add-book and
  register-member panels have anchor ids.
- Catalogue rows now carry a real miniature book cover (pure CSS):
  the shelf colour as the cloth, a darker spine edge, the title in
  serif and the author underneath — one colour per shelf, from the
  store (`coverFor`), so books added through the app get a cover too.
  Replaces the old initials-only tile.
- Overdue lines go through one helper now (`overdueStatus`): "1 day
  overdue · Rs 20", "3 days overdue · Rs 60" — the landing page's
  overdue line uses the same `plural` helper instead of its own
  inline singular/plural.
- DEFECT (found while exercising the forms): adding a book while a
  search or shelf filter was active left the new book filtered out
  of its own catalogue row. The add-book form now clears the search
  and filter on success, so the book just added is visible at once.
  Register a member had no such defect — the new member (LIB-1013
  onwards) appears in the register and can borrow immediately.
- 36 unit tests (`node --test test/logic.test.js test/app-flows.test.js`),
  all passing — including a new DOM-stub suite that drives the real
  Add-a-book and Register-a-member submit handlers end to end.
- Landing "On the shelves" availability no longer wraps mid-phrase.
- 36 unit tests (`node --test test/logic.test.js test/app-flows.test.js`), all passing.

## 1.0.0 — 2026-12-01

- First release: the full library system goes live.
- Landing page with real photos, six shelf cards, how-it-works,
  reading-room band and giant-type finale — every number from the
  seed data.
- Library app: searchable catalogue (24 titles, 61 copies), issue
  and return with 14-day due dates and Rs 20/day overdue fines,
  dashboard KPIs, member register, add-book form.
- Seed data: 12 members, 8 loans out, 3 overdue, Rs 100 fines
  collected, Rs 300 outstanding.
- 22 unit tests (`node --test test/logic.test.js`), all passing.
- `docs/ARCHITECTURE.md` documents the data model and flows.
