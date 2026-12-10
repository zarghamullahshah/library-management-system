/* Sahiwal Public Library — core logic tests.
   Run: node --test test/logic.test.js */

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../js/store.js');

/* In-memory localStorage so resetState/loadState can be tested in
   Node; the store checks typeof localStorage at call time. */
if (typeof localStorage === 'undefined') {
  const _mem = {};
  global.localStorage = {
    getItem: (k) => (k in _mem ? _mem[k] : null),
    setItem: (k, v) => { _mem[k] = String(v); },
    removeItem: (k) => { delete _mem[k]; }
  };
}

const AS_OF = '2026-12-01'; /* the day the seed data describes */

function fresh() { return S.seedState(); }

function repoFile(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

/* ---------- Dates ---------- */

test('due date is 14 days after the issue date', () => {
  assert.equal(S.dueDateFor('2026-11-24'), '2026-12-08');
  assert.equal(S.dueDateFor('2026-11-10'), '2026-11-24');
  assert.equal(S.dueDateFor('2026-12-20'), '2027-01-03'); /* crosses the year */
});

test('daysBetween counts whole days in both directions', () => {
  assert.equal(S.daysBetween('2026-11-24', '2026-12-01'), 7);
  assert.equal(S.daysBetween('2026-12-01', '2026-11-24'), -7);
  assert.equal(S.daysBetween('2026-11-24', '2026-11-24'), 0);
});

test('addDays handles month boundaries', () => {
  assert.equal(S.addDays('2026-11-28', 3), '2026-12-01');
  assert.equal(S.addDays('2026-02-27', 2), '2026-03-01');
});

/* ---------- Seed data ---------- */

test('seed catalogue: 24 titles, 61 copies, 6 shelves of 4', () => {
  const state = fresh();
  assert.equal(state.books.length, 24);
  assert.equal(S.totalCopies(state.books), 61);
  for (const c of S.CATEGORIES) {
    assert.equal(S.booksInCategory(state.books, c.id).length, 4, c.id);
  }
});

test('seed members: 12 members with LIB-#### ids', () => {
  const state = fresh();
  assert.equal(state.members.length, 12);
  assert.equal(state.members[0].id, 'LIB-1001');
  assert.equal(state.members[11].id, 'LIB-1012');
  assert.ok(state.members.every((m) => /^LIB-\d{4}$/.test(m.id)));
});

test('seed loans: 8 out, 3 overdue on 1 Dec 2026', () => {
  const state = fresh();
  assert.equal(S.activeLoans(state.loans).length, 8);
  const overdue = S.activeLoans(state.loans).filter((l) => S.isOverdue(l, AS_OF));
  assert.equal(overdue.length, 3);
  assert.deepEqual(overdue.map((l) => l.id).sort(), ['L-04', 'L-05', 'L-07']);
});

/* ---------- Fines ---------- */

test('fine is Rs 20 per day past the due date', () => {
  const state = fresh();
  const l04 = state.loans.find((l) => l.id === 'L-04'); /* due 28 Nov */
  const l05 = state.loans.find((l) => l.id === 'L-05'); /* due 24 Nov */
  const l07 = state.loans.find((l) => l.id === 'L-07'); /* due 26 Nov */
  assert.equal(S.daysOverdue(l04, AS_OF), 3);
  assert.equal(S.fineForLoan(l04, AS_OF), 60);
  assert.equal(S.daysOverdue(l05, AS_OF), 7);
  assert.equal(S.fineForLoan(l05, AS_OF), 140);
  assert.equal(S.daysOverdue(l07, AS_OF), 5);
  assert.equal(S.fineForLoan(l07, AS_OF), 100);
});

test('no fine on or before the due date', () => {
  const state = fresh();
  const l01 = state.loans.find((l) => l.id === 'L-01'); /* due 8 Dec */
  assert.equal(S.isOverdue(l01, AS_OF), false);
  assert.equal(S.fineForLoan(l01, AS_OF), 0);
  assert.equal(S.fineForLoan(l01, '2026-12-08'), 0); /* due day itself */
  assert.equal(S.fineForLoan(l01, '2026-12-09'), 20); /* one day late */
});

test('returned loans keep the fine they had at return', () => {
  const state = fresh();
  const l09 = state.loans.find((l) => l.id === 'L-09'); /* 2 days late */
  const l10 = state.loans.find((l) => l.id === 'L-10'); /* on time */
  assert.equal(S.daysOverdue(l09, AS_OF), 2);
  assert.equal(l09.finePaid, 40);
  assert.equal(S.daysOverdue(l10, AS_OF), 0);
  assert.equal(l10.finePaid, 0);
});

/* ---------- Availability ---------- */

test('available copies fall as books go out', () => {
  const state = fresh();
  assert.equal(S.availableCopies(state, 'b01'), 2); /* 3 copies, 1 out */
  assert.equal(S.availableCopies(state, 'b05'), 1); /* 2 copies, 1 out */
  assert.equal(S.availableCopies(state, 'b02'), 2); /* none out */
  assert.equal(S.availableCopies(state, 'nope'), 0);
});

/* ---------- Issue / return ---------- */

test('issue sets a 14-day due date and reduces availability', () => {
  const state = fresh();
  const res = S.issueBook(state, 'b02', 'LIB-1001', '2026-12-01');
  assert.equal(res.ok, true);
  assert.equal(res.loan.due, '2026-12-15');
  assert.equal(S.availableCopies(state, 'b02'), 1);
});

test('issue refuses a book with no copies left', () => {
  const state = fresh();
  /* b09 has 4 copies and 1 is already out (L-06); 3 more go out, then none left. */
  S.issueBook(state, 'b09', 'LIB-1001', '2026-12-01');
  S.issueBook(state, 'b09', 'LIB-1002', '2026-12-01');
  const fourth = S.issueBook(state, 'b09', 'LIB-1003', '2026-12-01');
  assert.equal(fourth.ok, true);
  assert.equal(S.availableCopies(state, 'b09'), 0);
  const fifth = S.issueBook(state, 'b09', 'LIB-1006', '2026-12-01');
  assert.equal(fifth.ok, false);
  assert.match(fifth.error, /All copies/);
});

test('issue refuses unknown books and members', () => {
  const state = fresh();
  assert.equal(S.issueBook(state, 'b99', 'LIB-1001', '2026-12-01').ok, false);
  assert.equal(S.issueBook(state, 'b01', 'LIB-9999', '2026-12-01').ok, false);
});

test('a member may hold at most 3 books', () => {
  const state = fresh();
  /* LIB-1001 already has 1 out (L-01). Two more are fine, a third is not. */
  assert.equal(S.issueBook(state, 'b02', 'LIB-1001', '2026-12-01').ok, true);
  assert.equal(S.issueBook(state, 'b04', 'LIB-1001', '2026-12-01').ok, true);
  const over = S.issueBook(state, 'b06', 'LIB-1001', '2026-12-01');
  assert.equal(over.ok, false);
  assert.match(over.error, /already has 3/);
});

test('return on time charges nothing; return late charges Rs 20 a day', () => {
  const state = fresh();
  const onTime = S.returnBook(state, 'L-01', '2026-12-05');
  assert.equal(onTime.ok, true);
  assert.equal(onTime.fine, 0);
  assert.equal(S.availableCopies(state, 'b01'), 3);

  const late = S.returnBook(state, 'L-04', '2026-12-01'); /* due 28 Nov */
  assert.equal(late.ok, true);
  assert.equal(late.fine, 60);
  assert.equal(late.loan.finePaid, 60);
});

test('return refuses unknown loans and double returns', () => {
  const state = fresh();
  assert.equal(S.returnBook(state, 'L-99', '2026-12-01').ok, false);
  assert.equal(S.returnBook(state, 'L-09', '2026-12-01').ok, false); /* already returned */
  assert.equal(S.returnBook(state, 'L-01', '2026-12-01').ok, true);
  assert.equal(S.returnBook(state, 'L-01', '2026-12-01').ok, false);
});

/* ---------- Lookups & search ---------- */

test('book and member lookups return null for unknown ids', () => {
  const state = fresh();
  assert.equal(S.bookById(state.books, 'b14').title, 'Raja Gidh');
  assert.equal(S.bookById(state.books, 'b99'), null);
  assert.equal(S.memberById(state.members, 'LIB-1007').name, 'Hassan Raza');
  assert.equal(S.memberById(state.members, 'LIB-9999'), null);
});

test('search finds by title, author and shelf', () => {
  const state = fresh();
  assert.equal(S.searchBooks(state.books, 'ghalib').length, 1);
  assert.equal(S.searchBooks(state.books, 'hosseini').length, 2);
  assert.equal(S.searchBooks(state.books, 'css').length, 4);
  assert.equal(S.searchBooks(state.books, '').length, 24);
  assert.equal(S.searchBooks(state.books, 'zzzz').length, 0);
});

/* ---------- Stats ---------- */

test('library stats match the seed data on 1 Dec 2026', () => {
  const state = fresh();
  const st = S.libraryStats(state, AS_OF);
  assert.deepEqual(st, {
    titles: 24,
    copies: 61,
    onShelf: 53,
    issued: 8,
    overdue: 3,
    members: 12,
    borrowing: 8, /* 8 active loans, 8 distinct members */
    finesCollected: 100, /* Rs 40 + Rs 60 from the two late returns */
    finesOutstanding: 300 /* Rs 60 + Rs 140 + Rs 100 still out */
  });
});

/* The hero once said "12 members borrowing" — the total membership,
   not the members with books out — and the overdue line and app KPIs
   still carried the 1 Dec figures (3 overdue / Rs 300) while the
   seed on 7 Dec gives 5 overdue / Rs 820. The fallbacks now match
   the seed, and the landing reads the borrowing count from the
   store instead of the membership total. */
test('hero borrowing count and fine fallbacks match the seed', () => {
  const state = fresh();
  const st = S.libraryStats(state, AS_OF);
  assert.equal(st.borrowing, 8);
  assert.equal(st.members, 12);
  const html = repoFile('index.html');
  assert.ok(html.includes('data-count="8">8<'), 'hero members-borrowing fallback is not 8');
  assert.ok(html.includes('5 books overdue today · Rs 820 in fines outstanding · Rs 100 in fines collected so far'),
    'overdue-line fallback is stale');
  const app = repoFile('app.html');
  assert.ok(app.includes('id="kpi-overdue">5<'), 'app overdue KPI fallback is not 5');
  assert.ok(app.includes('id="kpi-outstanding">Rs 820<'), 'app outstanding-fines KPI fallback is not Rs 820');
  const landing = repoFile('js/landing.js');
  assert.ok(landing.includes("setCount('stat-members', stats.borrowing)"),
    'landing still shows the membership total as borrowing');
});

test('category stats add up to the library totals', () => {
  const state = fresh();
  const cats = S.categoryStats(state, AS_OF);
  assert.equal(cats.length, 6);
  assert.equal(cats.reduce((s, c) => s + c.titles, 0), 24);
  assert.equal(cats.reduce((s, c) => s + c.copies, 0), 61);
  assert.equal(cats.reduce((s, c) => s + c.onShelf, 0), 53);
  assert.equal(cats.reduce((s, c) => s + c.issued, 0), 8);
  const children = cats.find((c) => c.id === 'children');
  assert.deepEqual(
    { titles: children.titles, copies: children.copies, onShelf: children.onShelf },
    { titles: 4, copies: 13, onShelf: 12 }
  );
});

test('stats move correctly after an issue and a return', () => {
  const state = fresh();
  S.issueBook(state, 'b02', 'LIB-1012', '2026-12-01');
  let st = S.libraryStats(state, AS_OF);
  assert.equal(st.issued, 9);
  assert.equal(st.onShelf, 52);
  S.returnBook(state, 'L-05', '2026-12-01'); /* 7 days late, Rs 140 */
  st = S.libraryStats(state, AS_OF);
  assert.equal(st.issued, 8);
  assert.equal(st.overdue, 2);
  assert.equal(st.finesCollected, 240);
  assert.equal(st.finesOutstanding, 160);
});

/* ---------- Local dates, pluralisation, reset ---------- */

test('localISO uses the reader’s calendar date, not UTC', () => {
  /* Built from local components, so true in any timezone. */
  assert.equal(S.localISO(new Date(2026, 11, 4, 1, 30, 0)), '2026-12-04');
  assert.equal(S.localISO(new Date(2026, 0, 1, 0, 5, 0)), '2026-01-01');
  assert.equal(S.localISO(new Date(2026, 11, 31, 23, 59, 0)), '2026-12-31');
  /* 01:00 in Pakistan is 20:00 UTC the day before — the old
     toISOString() stamped the wrong day. Only asserted where the
     machine actually runs on PKT. */
  if (new Date().getTimezoneOffset() === -300) {
    assert.equal(S.localISO(new Date(Date.UTC(2026, 11, 3, 20, 0, 0))), '2026-12-04');
    assert.equal(new Date(Date.UTC(2026, 11, 3, 20, 0, 0)).toISOString().slice(0, 10), '2026-12-03');
  }
  /* todayISO agrees with the local calendar date. */
  assert.equal(S.todayISO(), S.localISO(new Date()));
});

test('plural says "1 day" and "2 days"', () => {
  assert.equal(S.plural(0, 'day'), '0 days');
  assert.equal(S.plural(1, 'day'), '1 day');
  assert.equal(S.plural(2, 'day'), '2 days');
  assert.equal(S.plural(1, 'book'), '1 book');
  assert.equal(S.plural(3, 'book'), '3 books');
});

test('reset restores the exact seed after issues, returns and adds', () => {
  const state = fresh();
  S.issueBook(state, 'b02', 'LIB-1012', '2026-12-04');
  S.returnBook(state, 'L-01', '2026-12-04');
  S.addBook(state, 'Test Title', 'Test Author', 'fiction', 1);
  S.addMember(state, 'Test Person', '0300-0000000');
  assert.equal(state.loans.filter((l) => l.returned).length, 4);
  assert.equal(state.books.length, 25);
  assert.equal(state.members.length, 13);
  const reset = S.resetState();
  assert.deepEqual(reset, S.seedState());
  const reloaded = S.loadState();
  assert.deepEqual(reloaded, S.seedState());
  assert.equal(reloaded.loans.filter((l) => l.returned).length, 3);
  assert.equal(reloaded.books.length, 24);
  assert.equal(reloaded.members.length, 12);
});

/* ---------- Add book / member ---------- */

/* ---------- Book covers ---------- */

test('every book has cover data: title, author and a shelf colour', () => {
  const state = fresh();
  for (const b of state.books) {
    const cover = S.coverFor(b);
    assert.equal(cover.title, b.title);
    assert.equal(cover.author, b.author);
    assert.equal(cover.category, b.category);
    assert.match(cover.color, /^#[0-9a-f]{6}$/, b.id);
    assert.match(cover.spine, /^#[0-9a-f]{6}$/, b.id);
    assert.notEqual(cover.color, cover.spine, b.id + ' spine must differ from the cloth');
  }
});

test('each shelf has its own cover colour', () => {
  const colours = S.CATEGORIES.map((c) => S.coverFor({ title: 'T', author: 'A', category: c.id }).color);
  assert.equal(new Set(colours).size, 6);
});

test('coverFor works for a book added through the app, and falls back safely', () => {
  const state = fresh();
  const res = S.addBook(state, 'The God of Small Things', 'Arundhati Roy', 'fiction', 2);
  const cover = S.coverFor(res.book);
  assert.equal(cover.title, 'The God of Small Things');
  assert.equal(cover.author, 'Arundhati Roy');
  assert.equal(cover.category, 'fiction');
  assert.equal(cover.color, S.coverFor({ title: '', author: '', category: 'fiction' }).color);
  /* Unknown shelf: the library green, never a crash. */
  const fallback = S.coverFor({ title: 'Mystery', author: 'Anon', category: 'nope' });
  assert.equal(fallback.color, '#1e5631');
});

/* ---------- Overdue status line ---------- */

test('overdueStatus says "1 day overdue · Rs 20" — the audit example', () => {
  const state = fresh();
  const l03 = state.loans.find((l) => l.id === 'L-03'); /* Pakistan Affairs MCQs, due 2 Dec */
  assert.equal(S.overdueStatus(l03, '2026-12-03'), '1 day overdue · Rs 20');
  assert.equal(S.overdueStatus(l03, '2026-12-02'), null); /* due day itself */
  const l04 = state.loans.find((l) => l.id === 'L-04'); /* due 28 Nov */
  assert.equal(S.overdueStatus(l04, '2026-12-01'), '3 days overdue · Rs 60');
  const l01 = state.loans.find((l) => l.id === 'L-01'); /* due 8 Dec, not overdue */
  assert.equal(S.overdueStatus(l01, '2026-12-01'), null);
  const l09 = state.loans.find((l) => l.id === 'L-09'); /* already returned */
  assert.equal(S.overdueStatus(l09, '2026-12-01'), null);
});

/* ---------- Add book / register member, end to end ---------- */

test('addBook: the new book appears in the catalogue and the counts', () => {
  const state = fresh();
  const before = S.libraryStats(state, AS_OF);
  const res = S.addBook(state, 'The God of Small Things', 'Arundhati Roy', 'fiction', 2);
  assert.equal(res.ok, true);
  assert.equal(res.book.id, 'b25');
  assert.equal(res.book.year, new Date().getFullYear());
  /* It is findable by search and by shelf, and it can be issued. */
  assert.equal(S.searchBooks(state.books, 'small things').length, 1);
  assert.equal(S.booksInCategory(state.books, 'fiction').length, 5);
  assert.equal(S.availableCopies(state, 'b25'), 2);
  const issued = S.issueBook(state, 'b25', 'LIB-1012', '2026-12-01');
  assert.equal(issued.ok, true);
  assert.equal(S.availableCopies(state, 'b25'), 1);
  /* The dashboard counts move with it. */
  const after = S.libraryStats(state, AS_OF);
  assert.equal(after.titles, before.titles + 1);
  assert.equal(after.copies, before.copies + 2);
  assert.equal(after.onShelf, before.onShelf + 1);
  assert.equal(after.issued, before.issued + 1);
});

test('addBook defaults to one copy and refuses bad input', () => {
  const state = fresh();
  assert.equal(S.addBook(state, 'One Copy', 'A. U. Thor', 'urdu', 0).book.copies, 1);
  assert.equal(S.addBook(state, 'No Copies', 'A. U. Thor', 'urdu', NaN).book.copies, 1);
  assert.equal(S.addBook(state, '', 'A. U. Thor', 'urdu', 1).ok, false);
  assert.equal(S.addBook(state, 'Title', '', 'urdu', 1).ok, false);
  assert.equal(S.addBook(state, 'Title', 'A. U. Thor', 'nope', 1).ok, false);
});

test('addMember: the new member appears in the register and the counts', () => {
  const state = fresh();
  const before = S.libraryStats(state, AS_OF);
  const res = S.addMember(state, 'Sara Malik', '0313-4567890');
  assert.equal(res.ok, true);
  assert.equal(res.member.id, 'LIB-1013');
  assert.equal(res.member.joined, S.todayISO()); /* local date, not UTC */
  assert.equal(S.memberById(state.members, 'LIB-1013').name, 'Sara Malik');
  assert.equal(S.memberById(state.members, 'LIB-1013').phone, '0313-4567890');
  /* The new member can borrow straight away. */
  const issued = S.issueBook(state, 'b02', 'LIB-1013', '2026-12-01');
  assert.equal(issued.ok, true);
  assert.equal(S.loansForMember(state.loans, 'LIB-1013').length, 1);
  const after = S.libraryStats(state, AS_OF);
  assert.equal(after.members, before.members + 1);
  /* A second registration takes the next number. */
  const omar = S.addMember(state, 'Omar Farooq', '');
  assert.equal(omar.ok, true);
  assert.equal(omar.member.id, 'LIB-1014');
  assert.equal(omar.member.phone, '');
  assert.equal(S.addMember(state, '', '').ok, false);
});


/* The reading-room band reused the hero photo, so the same image
   appeared twice on the landing; the footers had no phone or email. */
test('no image repeats on the landing, footers carry contact details', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const srcs = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  const dupes = srcs.filter((s, i) => srcs.indexOf(s) !== i);
  assert.deepEqual(dupes, [], 'an image appears twice on the landing: ' + dupes.join(', '));
  assert.ok(html.includes('class="band-photo"'), 'photo band missing');
  const band = html.slice(html.indexOf('class="band-photo"'), html.indexOf('</section>', html.indexOf('class="band-photo"')));
  assert.ok(band.includes('assets/reading-room.jpg'), 'photo band does not use the reading-room photo');
  assert.ok(html.includes('story-shelf'), 'Visit shelf missing');
  ['The Kite Runner', 'Sapiens', 'Raja Gidh'].forEach((t) => {
    assert.ok(html.includes(t), 'Visit shelf misses ' + t);
  });
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  assert.ok(css.includes('.book-cover.lg'), 'large cover style missing');
  ['index.html', 'app.html'].forEach((page) => {
    const p = fs.readFileSync(__dirname + '/../' + page, 'utf8');
    const footer = p.slice(p.indexOf('<footer'), p.indexOf('</footer>'));
    assert.ok(footer.includes('href="tel:03215550145"'), page + ' footer has no tappable phone');
    assert.ok(footer.includes('href="mailto:info@sahiwalpubliclibrary.pk"'), page + ' footer has no email');
  });
});

/* The app nav hid every plain link below 860px, so Issue, Catalogue,
   Loans, Members, Add and Register were reachable only by scrolling;
   and the small buttons were ~28px tall, too small to tap reliably. */
test('app nav stays a scrollable anchor row on phones, small buttons are 40px', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync(__dirname + '/../css/main.css', 'utf8');
  assert.ok(!css.includes('.nav-links a:not(.btn) { display: none; }'),
    'nav links are still hidden on phones');
  const mq = css.slice(css.indexOf('@media (max-width: 860px)'));
  assert.ok(mq.includes('overflow-x: auto'), 'nav row does not scroll sideways on phones');
  assert.ok(/\.mini-btn \{[^}]*min-height: 40px/.test(css), 'mini buttons are not 40px tall');
  assert.ok(/\.nav-links a \{[^}]*min-height: 40px/s.test(mq), 'nav links are not 40px tall on phones');
  const app = fs.readFileSync(__dirname + '/../app.html', 'utf8');
  const nav = app.slice(app.indexOf('<nav'), app.indexOf('</nav>'));
  ['#issue', '#catalogue', '#loans', '#members', '#add-book', '#add-member'].forEach((a) => {
    assert.ok(nav.includes('href="' + a + '"'), 'app nav misses ' + a);
  });
});
