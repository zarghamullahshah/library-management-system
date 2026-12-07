/* Library app: catalogue, issue/return, members, KPIs.
   Everything persists in localStorage; the seed data returns on
   "Reset demo data". */

(function () {
  'use strict';
  var S = window.LibraryStore;
  var state = S.loadState();
  var today = S.todayISO();

  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* Format a YYYY-MM-DD date from its parts, never through a Date
     object: a UTC-midnight Date renders as the previous day in
     timezones behind UTC. */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(iso) {
    if (!iso) return '—';
    var p = String(iso).split('-');
    return (+p[2]) + ' ' + MONTHS[(+p[1]) - 1] + ' ' + p[0];
  }

  function refresh() {
    S.saveState(state);
    today = S.todayISO();
    renderKpis();
    renderCatalogue();
    renderLoans();
    renderMembers();
    fillSelects();
  }

  /* ---------- KPIs ---------- */
  function renderKpis() {
    var st = S.libraryStats(state, today);
    $('kpi-shelf').textContent = st.onShelf;
    $('kpi-issued').textContent = st.issued;
    $('kpi-overdue').textContent = st.overdue;
    $('kpi-members').textContent = st.members;
    $('kpi-fines').textContent = 'Rs ' + st.finesCollected;
    $('kpi-outstanding').textContent = 'Rs ' + st.finesOutstanding;
    $('kpi-sub').textContent = st.titles + ' titles · ' + st.copies + ' copies in the library';
  }

  function icon(path) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
  }
  var ICON_BOOK = 'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z';
  var ICON_CHECK = 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';

  /* ---------- Catalogue ---------- */
  function renderCatalogue() {
    var q = ($('search').value || '').trim();
    var cat = $('filter-cat').value;
    var list = S.searchBooks(state.books, q);
    if (cat) list = list.filter(function (b) { return b.category === cat; });
    var body = $('catalogue-body');
    if (!list.length) {
      body.innerHTML = '<tr><td colspan="6">No books match that search.</td></tr>';
      return;
    }
    body.innerHTML = list.map(function (b) {
      var avail = S.availableCopies(state, b.id);
      var c = S.categoryById(b.category);
      var cover = S.coverFor(b);
      var pill = avail > 0
        ? '<span class="status ok">' + avail + ' of ' + b.copies + ' available</span>'
        : '<span class="status overdue">All out</span>';
      return '<tr><td class="book-cell"><span class="book-cover" style="--cover:' + cover.color + ';--spine:' + cover.spine + '" aria-hidden="true"><span class="book-cover-title">' + esc(cover.title) + '</span><span class="book-cover-author">' + esc(cover.author) + '</span></span><span><b>' + esc(b.title) + '</b><br><span class="muted small">' + esc(b.author) + ' · ' + b.year + '</span></span></td>' +
        '<td>' + esc(c ? c.name : b.category) + '</td>' +
        '<td>' + b.copies + '</td><td>' + avail + '</td><td>' + pill + '</td>' +
        '<td><button class="mini-btn primary" data-issue="' + b.id + '"' + (avail <= 0 ? ' disabled' : '') + '>' + icon(ICON_BOOK) + 'Issue</button></td></tr>';
    }).join('');
    body.querySelectorAll('[data-issue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('issue-book').value = btn.getAttribute('data-issue');
        $('issue-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
        $('issue-member').focus();
      });
    });
  }

  /* ---------- Loans ---------- */
  function renderLoans() {
    var active = S.activeLoans(state.loans).slice().sort(function (a, b) {
      return a.due < b.due ? -1 : 1;
    });
    var body = $('loans-body');
    if (!active.length) {
      body.innerHTML = '<tr><td colspan="6">Nothing is out at the moment.</td></tr>';
    } else {
      body.innerHTML = active.map(function (l) {
        var book = S.bookById(state.books, l.bookId);
        var member = S.memberById(state.members, l.memberId);
        var over = S.isOverdue(l, today);
        var overdueText = S.overdueStatus(l, today);
        var status = over
          ? '<span class="status overdue">' + overdueText + '</span>'
          : '<span class="status ok">Due ' + fmtDate(l.due) + '</span>';
        return '<tr><td><b>' + esc(book ? book.title : l.bookId) + '</b></td>' +
          '<td>' + esc(member ? member.name : l.memberId) + '<br><span class="muted small">' + esc(l.memberId) + '</span></td>' +
          '<td>' + fmtDate(l.issued) + '</td><td>' + fmtDate(l.due) + '</td><td>' + status + '</td>' +
          '<td><button class="mini-btn primary" data-return="' + l.id + '">' + icon(ICON_CHECK) + 'Return</button></td></tr>';
      }).join('');
    }
    body.querySelectorAll('[data-return]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = S.returnBook(state, btn.getAttribute('data-return'), S.todayISO());
        if (res.ok) {
          refresh();
          window.showToast(res.fine > 0
            ? 'Returned. Rs ' + res.fine + ' overdue fine collected.'
            : 'Returned on time. Thank you.');
        } else {
          window.showToast(res.error);
        }
      });
    });

    var returned = state.loans.filter(function (l) { return l.returned; })
      .slice().sort(function (a, b) { return a.returned < b.returned ? 1 : -1; }).slice(0, 5);
    $('history-body').innerHTML = returned.length ? returned.map(function (l) {
      var book = S.bookById(state.books, l.bookId);
      var member = S.memberById(state.members, l.memberId);
      return '<tr><td>' + esc(book ? book.title : l.bookId) + '</td>' +
        '<td>' + esc(member ? member.name : l.memberId) + '</td>' +
        '<td>' + fmtDate(l.returned) + '</td>' +
        '<td>' + (l.finePaid > 0 ? 'Rs ' + l.finePaid : '—') + '</td></tr>';
    }).join('') : '<tr><td colspan="4">No returns yet.</td></tr>';
  }

  /* ---------- Members ---------- */
  function renderMembers() {
    $('members-body').innerHTML = state.members.map(function (m) {
      var out = S.loansForMember(state.loans, m.id).length;
      var overdue = S.loansForMember(state.loans, m.id)
        .filter(function (l) { return S.isOverdue(l, today); }).length;
      var pill = overdue > 0
        ? '<span class="status overdue">' + overdue + ' overdue</span>'
        : out > 0
          ? '<span class="status ok">' + out + ' out</span>'
          : '<span class="status">No loans</span>';
      return '<tr><td><b>' + esc(m.id) + '</b></td><td>' + esc(m.name) + '</td>' +
        '<td>' + esc(m.phone || '—') + '</td><td>' + fmtDate(m.joined) + '</td>' +
        '<td>' + out + '</td><td>' + pill + '</td></tr>';
    }).join('');
  }

  /* ---------- Forms ---------- */
  function fillSelects() {
    var bookSel = $('issue-book');
    var keepBook = bookSel.value;
    bookSel.innerHTML = state.books.map(function (b) {
      var avail = S.availableCopies(state, b.id);
      return '<option value="' + b.id + '"' + (avail <= 0 ? ' disabled' : '') + '>' +
        esc(b.title) + ' — ' + esc(b.author) + ' (' + avail + ' available)</option>';
    }).join('');
    if (keepBook) bookSel.value = keepBook;

    var memberSel = $('issue-member');
    var keepMember = memberSel.value;
    memberSel.innerHTML = state.members.map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.id) + ' — ' + esc(m.name) + '</option>';
    }).join('');
    if (keepMember) memberSel.value = keepMember;

    var catSel = $('add-cat');
    if (!catSel.options.length) {
      catSel.innerHTML = S.CATEGORIES.map(function (c) {
        return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
      }).join('');
    }
  }

  $('issue-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var res = S.issueBook(state, $('issue-book').value, $('issue-member').value, S.todayISO());
    if (!res.ok) { window.showToast(res.error); return; }
    refresh();
    window.showToast('Issued. Due back ' + fmtDate(res.loan.due) + ' (14 days).');
  });

  $('add-book-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var res = S.addBook(state,
      $('add-title').value.trim(), $('add-author').value.trim(),
      $('add-cat').value, parseInt($('add-copies').value, 10));
    if (!res.ok) { window.showToast(res.error); return; }
    /* Clear the search and shelf filter, so the book just added is
       actually visible in the catalogue — with a search active it
       would otherwise be filtered out of its own row. */
    $('search').value = '';
    $('filter-cat').value = '';
    refresh();
    e.target.reset();
    window.showToast('Added "' + res.book.title + '" to the catalogue.');
  });

  $('add-member-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var res = S.addMember(state, $('add-name').value.trim(), $('add-phone').value.trim());
    if (!res.ok) { window.showToast(res.error); return; }
    refresh();
    e.target.reset();
    window.showToast(res.member.name + ' joined as ' + res.member.id + '.');
  });

  $('search').addEventListener('input', renderCatalogue);
  $('filter-cat').addEventListener('change', renderCatalogue);

  /* Reset: two-step inline confirm on the button itself. A native
     window.confirm dialog is unanswerable in some browsers and
     embedded views, which left the reset looking broken — the button
     arms for 4 seconds and a second click runs the reset. After the
     reset the state is re-read from storage, so what renders is
     exactly what is persisted. */
  var resetBtn = $('reset-data');
  var resetArmed = null;
  function disarmReset() {
    if (resetArmed) { clearTimeout(resetArmed); resetArmed = null; }
    resetBtn.classList.remove('armed');
    resetBtn.textContent = 'Reset demo data';
  }
  resetBtn.addEventListener('click', function () {
    if (!resetArmed) {
      resetArmed = setTimeout(disarmReset, 4000);
      resetBtn.classList.add('armed');
      resetBtn.textContent = 'Click again to confirm reset';
      return;
    }
    disarmReset();
    S.resetState();
    state = S.loadState();
    refresh();
    window.showToast('Demo data reset.');
  });

  refresh();
})();
