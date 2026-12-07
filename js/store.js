/* Sahiwal Public Library — shared data layer.
   One store for the landing page and the library app: the same seed
   data drives the catalogue, the loans, the members and every number
   on the landing page.

   Storage: localStorage on this device (key sahiwal-library-v1).
   All loan, due-date and fine maths is pure and unit tested
   (test/logic.test.js). Works in the browser and in Node. */

'use strict';

var LOAN_DAYS = 14;
var FINE_PER_DAY = 20; /* Rs per overdue day */
var MAX_LOANS_PER_MEMBER = 3;
var STORAGE_KEY = 'sahiwal-library-v1';

/* ================= Categories ================= */

var CATEGORIES = [
  { id: 'fiction', name: 'Fiction', photo: 'assets/cat-fiction.jpg',
    cover: '#6b3a2a', spine: '#4e2a1e',
    blurb: 'Novels that travel the world — from Kabul to London, one shelf over.' },
  { id: 'nonfiction', name: 'Non-fiction', photo: 'assets/cat-nonfiction.jpg',
    cover: '#2e5a6b', spine: '#21414f',
    blurb: 'History, science and ideas: the books readers argue about at the desk.' },
  { id: 'children', name: 'Children', photo: 'assets/cat-children.jpg',
    cover: '#b7791f', spine: '#8f5f18',
    blurb: 'Picture books and first novels for the youngest readers in Sahiwal.' },
  { id: 'urdu', name: 'Urdu literature', photo: 'assets/cat-urdu.jpg',
    cover: '#5b3a6b', spine: '#452c52',
    blurb: 'The classics of Urdu adab — Ghalib, Ruswa, Bano Qudsia and more.' },
  { id: 'css', name: 'CSS exam prep', photo: 'assets/cat-css.jpg',
    cover: '#1e5631', spine: '#153d22',
    blurb: 'Pakistan Affairs, Everyday Science and English for CSS aspirants.' },
  { id: 'islamic', name: 'Islamic studies', photo: 'assets/cat-islamic.jpg',
    cover: '#2f6b4f', spine: '#234f3a',
    blurb: 'Seerah, tafseer and hadith for study at home and in the reading room.' }
];

function categoryById(id) {
  return CATEGORIES.find(function (c) { return c.id === id; }) || null;
}

/* The data behind a book's cover: title, author and the shelf's
   colours. The catalogue renders a real miniature cover from this
   (pure CSS, no image files) — every book, seed or added, has one. */
function coverFor(book) {
  var c = book ? categoryById(book.category) : null;
  if (!c) c = categoryById('css'); /* library green fallback */
  return {
    title: book ? book.title : '',
    author: book ? book.author : '',
    category: c.id,
    categoryName: c.name,
    color: c.cover,
    spine: c.spine
  };
}

/* ================= Books ================= */
/* copies = physical copies on the shelves. 24 titles, 61 copies. */

var BOOKS = [
  { id: 'b01', title: 'The Kite Runner', author: 'Khaled Hosseini', category: 'fiction', copies: 3, year: 2003 },
  { id: 'b02', title: 'A Thousand Splendid Suns', author: 'Khaled Hosseini', category: 'fiction', copies: 2, year: 2007 },
  { id: 'b03', title: 'The Alchemist', author: 'Paulo Coelho', category: 'fiction', copies: 3, year: 1988 },
  { id: 'b04', title: 'Pride and Prejudice', author: 'Jane Austen', category: 'fiction', copies: 2, year: 1813 },
  { id: 'b05', title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', category: 'nonfiction', copies: 2, year: 2011 },
  { id: 'b06', title: 'Pakistan: A Hard Country', author: 'Anatol Lieven', category: 'nonfiction', copies: 2, year: 2011 },
  { id: 'b07', title: 'How to Win Friends and Influence People', author: 'Dale Carnegie', category: 'nonfiction', copies: 3, year: 1936 },
  { id: 'b08', title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'nonfiction', copies: 2, year: 1988 },
  { id: 'b09', title: "Charlotte's Web", author: 'E. B. White', category: 'children', copies: 4, year: 1952 },
  { id: 'b10', title: 'The Jungle Book', author: 'Rudyard Kipling', category: 'children', copies: 3, year: 1894 },
  { id: 'b11', title: 'Matilda', author: 'Roald Dahl', category: 'children', copies: 3, year: 1988 },
  { id: 'b12', title: 'The Tale of Peter Rabbit', author: 'Beatrix Potter', category: 'children', copies: 3, year: 1902 },
  { id: 'b13', title: 'Umrao Jaan Ada', author: 'Mirza Hadi Ruswa', category: 'urdu', copies: 2, year: 1899 },
  { id: 'b14', title: 'Raja Gidh', author: 'Bano Qudsia', category: 'urdu', copies: 3, year: 1981 },
  { id: 'b15', title: 'Khuda Ki Basti', author: 'Shaukat Siddiqui', category: 'urdu', copies: 2, year: 1957 },
  { id: 'b16', title: 'Deewan-e-Ghalib', author: 'Mirza Ghalib', category: 'urdu', copies: 2, year: 1841 },
  { id: 'b17', title: 'Pakistan Affairs (MCQs)', author: 'M. Ikram Rabbani', category: 'css', copies: 3, year: 2023 },
  { id: 'b18', title: 'Everyday Science', author: 'M. Akram Kashmiri', category: 'css', copies: 2, year: 2022 },
  { id: 'b19', title: 'English (Precis & Composition)', author: 'Dogar Brothers', category: 'css', copies: 3, year: 2024 },
  { id: 'b20', title: 'Islamic Studies for CSS', author: 'Prof. Abdul Qayyum', category: 'css', copies: 2, year: 2023 },
  { id: 'b21', title: 'The Sealed Nectar (Ar-Raheeq Al-Makhtum)', author: 'Safi-ur-Rahman Mubarakpuri', category: 'islamic', copies: 3, year: 1979 },
  { id: 'b22', title: 'Tafseer Ibn Kathir (Abridged)', author: 'Ibn Kathir', category: 'islamic', copies: 2, year: 2000 },
  { id: 'b23', title: 'Riyad-us-Saliheen', author: 'Imam Nawawi', category: 'islamic', copies: 2, year: 2004 },
  { id: 'b24', title: 'The Noble Quran (English translation)', author: 'Abdullah Yusuf Ali', category: 'islamic', copies: 3, year: 1934 }
];

function bookById(books, id) {
  return books.find(function (b) { return b.id === id; }) || null;
}

function booksInCategory(books, categoryId) {
  return books.filter(function (b) { return b.category === categoryId; });
}

function totalCopies(books) {
  return books.reduce(function (sum, b) { return sum + b.copies; }, 0);
}

function searchBooks(books, query) {
  var q = String(query || '').trim().toLowerCase();
  if (!q) return books.slice();
  return books.filter(function (b) {
    return (b.title + ' ' + b.author + ' ' + b.category).toLowerCase().indexOf(q) !== -1;
  });
}

/* ================= Members ================= */

var MEMBERS = [
  { id: 'LIB-1001', name: 'Ahmed Raza', phone: '0301-2345678', joined: '2026-03-04' },
  { id: 'LIB-1002', name: 'Fatima Zahra', phone: '0302-3456789', joined: '2026-03-11' },
  { id: 'LIB-1003', name: 'Bilal Ahmed', phone: '0303-4567890', joined: '2026-04-02' },
  { id: 'LIB-1004', name: 'Ayesha Khan', phone: '0304-5678901', joined: '2026-04-19' },
  { id: 'LIB-1005', name: 'Usman Tariq', phone: '0305-6789012', joined: '2026-05-06' },
  { id: 'LIB-1006', name: 'Maryam Nawaz', phone: '0306-7890123', joined: '2026-05-21' },
  { id: 'LIB-1007', name: 'Hassan Raza', phone: '0307-8901234', joined: '2026-06-03' },
  { id: 'LIB-1008', name: 'Zainab Batool', phone: '0308-9012345', joined: '2026-06-17' },
  { id: 'LIB-1009', name: 'Ali Hamza', phone: '0309-0123456', joined: '2026-07-08' },
  { id: 'LIB-1010', name: 'Rabia Anwar', phone: '0310-1234567', joined: '2026-07-22' },
  { id: 'LIB-1011', name: 'Muhammad Umar', phone: '0311-2345678', joined: '2026-08-05' },
  { id: 'LIB-1012', name: 'Hira Shahid', phone: '0312-3456789', joined: '2026-08-19' }
];

function memberById(members, id) {
  return members.find(function (m) { return m.id === id; }) || null;
}

/* ================= Dates ================= */

function parseISO(iso) {
  var parts = String(iso).split('-');
  return Date.UTC(+parts[0], +parts[1] - 1, +parts[2]);
}

/* The calendar date of a Date in the reader's own timezone. The old
   code used toISOString() (UTC), which stamps the previous day for
   the first five hours of the morning in Pakistan (UTC+5). Date
   arithmetic below stays on UTC midnights — only "today" is local. */
function pad2(n) {
  return String(n).padStart(2, '0');
}

function localISO(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function fmtISO(date) {
  return date.toISOString().slice(0, 10);
}

function todayISO() {
  return localISO(new Date());
}

/* "1 day" / "2 days" — the loans table used to print "1 days". */
function plural(n, singular) {
  return n + ' ' + singular + (n === 1 ? '' : 's');
}

function addDays(iso, days) {
  var d = new Date(parseISO(iso));
  d.setUTCDate(d.getUTCDate() + days);
  return fmtISO(d);
}

function daysBetween(fromISO, toISO) {
  return Math.round((parseISO(toISO) - parseISO(fromISO)) / 86400000);
}

function dueDateFor(issueISO) {
  return addDays(issueISO, LOAN_DAYS);
}

/* ================= Loans ================= */
/* returned: null while the book is out. finePaid: fine actually
   collected when a late book came back (Rs). */

var LOANS = [
  { id: 'L-01', bookId: 'b01', memberId: 'LIB-1001', issued: '2026-11-24', due: '2026-12-08', returned: null, finePaid: 0 },
  { id: 'L-02', bookId: 'b14', memberId: 'LIB-1002', issued: '2026-11-20', due: '2026-12-04', returned: null, finePaid: 0 },
  { id: 'L-03', bookId: 'b17', memberId: 'LIB-1003', issued: '2026-11-18', due: '2026-12-02', returned: null, finePaid: 0 },
  { id: 'L-04', bookId: 'b05', memberId: 'LIB-1005', issued: '2026-11-14', due: '2026-11-28', returned: null, finePaid: 0 },
  { id: 'L-05', bookId: 'b21', memberId: 'LIB-1007', issued: '2026-11-10', due: '2026-11-24', returned: null, finePaid: 0 },
  { id: 'L-06', bookId: 'b09', memberId: 'LIB-1004', issued: '2026-11-26', due: '2026-12-10', returned: null, finePaid: 0 },
  { id: 'L-07', bookId: 'b03', memberId: 'LIB-1009', issued: '2026-11-12', due: '2026-11-26', returned: null, finePaid: 0 },
  { id: 'L-08', bookId: 'b19', memberId: 'LIB-1006', issued: '2026-11-27', due: '2026-12-11', returned: null, finePaid: 0 },
  /* Returned loans — the library's history, including two late returns. */
  { id: 'L-09', bookId: 'b02', memberId: 'LIB-1008', issued: '2026-10-28', due: '2026-11-11', returned: '2026-11-13', finePaid: 40 },
  { id: 'L-10', bookId: 'b11', memberId: 'LIB-1010', issued: '2026-10-30', due: '2026-11-13', returned: '2026-11-12', finePaid: 0 },
  { id: 'L-11', bookId: 'b23', memberId: 'LIB-1011', issued: '2026-11-02', due: '2026-11-16', returned: '2026-11-19', finePaid: 60 }
];

function activeLoans(loans) {
  return loans.filter(function (l) { return !l.returned; });
}

function loansForBook(loans, bookId) {
  return activeLoans(loans).filter(function (l) { return l.bookId === bookId; });
}

function loansForMember(loans, memberId) {
  return activeLoans(loans).filter(function (l) { return l.memberId === memberId; });
}

function availableCopies(state, bookId) {
  var book = bookById(state.books, bookId);
  if (!book) return 0;
  return book.copies - loansForBook(state.loans, bookId).length;
}

function isOverdue(loan, asOfISO) {
  return !loan.returned && daysBetween(loan.due, asOfISO) > 0;
}

function daysOverdue(loan, asOfISO) {
  if (loan.returned) return Math.max(0, daysBetween(loan.due, loan.returned));
  return Math.max(0, daysBetween(loan.due, asOfISO));
}

/* Fine owed on a loan: Rs 20 per day past the due date. For a
   returned loan it is the fine at return; for an active loan it is
   the fine running today. */
function fineForLoan(loan, asOfISO) {
  return daysOverdue(loan, asOfISO) * FINE_PER_DAY;
}

/* The overdue line for the loans table, in one place so the grammar
   is right everywhere: "1 day overdue · Rs 20", "3 days overdue ·
   Rs 60". Null when the loan is not overdue. */
function overdueStatus(loan, asOfISO) {
  if (!isOverdue(loan, asOfISO)) return null;
  return plural(daysOverdue(loan, asOfISO), 'day') + ' overdue · Rs ' + fineForLoan(loan, asOfISO);
}

/* Issue a book. Returns { ok: true, loan } or { ok: false, error }. */
function issueBook(state, bookId, memberId, issueISO) {
  var book = bookById(state.books, bookId);
  if (!book) return { ok: false, error: 'No such book.' };
  var member = memberById(state.members, memberId);
  if (!member) return { ok: false, error: 'No such member.' };
  if (availableCopies(state, bookId) <= 0) {
    return { ok: false, error: 'All copies of "' + book.title + '" are out.' };
  }
  if (loansForMember(state.loans, memberId).length >= MAX_LOANS_PER_MEMBER) {
    return { ok: false, error: member.name + ' already has ' + MAX_LOANS_PER_MEMBER + ' books out.' };
  }
  var n = state.loans.length + 1;
  var loan = {
    id: 'L-' + String(n).padStart(2, '0'),
    bookId: bookId, memberId: memberId,
    issued: issueISO, due: dueDateFor(issueISO),
    returned: null, finePaid: 0
  };
  state.loans.push(loan);
  return { ok: true, loan: loan };
}

/* Return a book. Returns { ok: true, loan, fine } or { ok: false, error }. */
function returnBook(state, loanId, returnISO) {
  var loan = state.loans.find(function (l) { return l.id === loanId; }) || null;
  if (!loan) return { ok: false, error: 'No such loan.' };
  if (loan.returned) return { ok: false, error: 'That book was already returned.' };
  loan.returned = returnISO;
  loan.finePaid = fineForLoan(loan, returnISO);
  return { ok: true, loan: loan, fine: loan.finePaid };
}

function addBook(state, title, author, category, copies) {
  if (!title || !author) return { ok: false, error: 'Title and author are required.' };
  if (!categoryById(category)) return { ok: false, error: 'Pick a shelf (category).' };
  var n = Math.max.apply(null, state.books.map(function (b) { return +b.id.slice(1); })) + 1;
  var book = {
    id: 'b' + String(n).padStart(2, '0'),
    title: title, author: author, category: category,
    copies: Math.max(1, +copies || 1), year: new Date().getFullYear()
  };
  state.books.push(book);
  return { ok: true, book: book };
}

function addMember(state, name, phone) {
  if (!name) return { ok: false, error: 'A name is required.' };
  var n = 1000 + state.members.length + 1;
  var member = { id: 'LIB-' + n, name: name, phone: phone || '', joined: todayISO() };
  state.members.push(member);
  return { ok: true, member: member };
}

/* ================= Stats (landing page + dashboard) ================= */

function libraryStats(state, asOfISO) {
  var active = activeLoans(state.loans);
  var overdue = active.filter(function (l) { return isOverdue(l, asOfISO); });
  return {
    titles: state.books.length,
    copies: totalCopies(state.books),
    onShelf: totalCopies(state.books) - active.length,
    issued: active.length,
    overdue: overdue.length,
    members: state.members.length,
    borrowing: new Set(active.map(function (l) { return l.memberId; })).size,
    finesCollected: state.loans.reduce(function (s, l) { return s + (l.finePaid || 0); }, 0),
    finesOutstanding: overdue.reduce(function (s, l) { return s + fineForLoan(l, asOfISO); }, 0)
  };
}

function categoryStats(state, asOfISO) {
  return CATEGORIES.map(function (c) {
    var books = booksInCategory(state.books, c.id);
    var issued = books.reduce(function (s, b) { return s + loansForBook(state.loans, b.id).length; }, 0);
    return {
      id: c.id, name: c.name, photo: c.photo, blurb: c.blurb,
      titles: books.length,
      copies: books.reduce(function (s, b) { return s + b.copies; }, 0),
      onShelf: books.reduce(function (s, b) { return s + b.copies; }, 0) - issued,
      issued: issued
    };
  });
}

/* ================= State ================= */

function seedState() {
  return {
    books: JSON.parse(JSON.stringify(BOOKS)),
    members: JSON.parse(JSON.stringify(MEMBERS)),
    loans: JSON.parse(JSON.stringify(LOANS))
  };
}

function loadState() {
  if (typeof localStorage === 'undefined') return seedState();
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    var data = JSON.parse(raw);
    if (!data.books || !data.members || !data.loans) return seedState();
    return data;
  } catch (e) {
    return seedState();
  }
}

function saveState(state) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

function resetState() {
  var state = seedState();
  saveState(state);
  return state;
}

var api = {
  LOAN_DAYS: LOAN_DAYS, FINE_PER_DAY: FINE_PER_DAY,
  MAX_LOANS_PER_MEMBER: MAX_LOANS_PER_MEMBER, STORAGE_KEY: STORAGE_KEY,
  CATEGORIES: CATEGORIES, BOOKS: BOOKS, MEMBERS: MEMBERS, LOANS: LOANS,
  categoryById: categoryById, bookById: bookById,
  booksInCategory: booksInCategory, totalCopies: totalCopies,
  searchBooks: searchBooks, memberById: memberById,
  parseISO: parseISO, fmtISO: fmtISO, todayISO: todayISO,
  localISO: localISO, plural: plural, coverFor: coverFor,
  addDays: addDays, daysBetween: daysBetween, dueDateFor: dueDateFor,
  activeLoans: activeLoans, loansForBook: loansForBook,
  loansForMember: loansForMember, availableCopies: availableCopies,
  isOverdue: isOverdue, daysOverdue: daysOverdue, fineForLoan: fineForLoan,
  overdueStatus: overdueStatus,
  issueBook: issueBook, returnBook: returnBook,
  addBook: addBook, addMember: addMember,
  libraryStats: libraryStats, categoryStats: categoryStats,
  seedState: seedState, loadState: loadState, saveState: saveState,
  resetState: resetState
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.LibraryStore = api;
