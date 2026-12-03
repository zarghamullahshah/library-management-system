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

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(S.parseISO(iso));
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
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
      var pill = avail > 0
        ? '<span class="status ok">' + avail + ' of ' + b.copies + ' available</span>'
        : '<span class="status overdue">All out</span>';
      return '<tr><td><b>' + esc(b.title) + '</b><br><span class="muted small">' + esc(b.author) + ' · ' + b.year + '</span></td>' +
        '<td>' + esc(c ? c.name : b.category) + '</td>' +
        '<td>' + b.copies + '</td><td>' + avail + '</td><td>' + pill + '</td>' +
        '<td><button class="mini-btn primary" data-issue="' + b.id + '"' + (avail <= 0 ? ' disabled' : '') + '>Issue</button></td></tr>';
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
        var fine = S.fineForLoan(l, today);
        var status = over
          ? '<span class="status overdue">' + S.daysOverdue(l, today) + ' days overdue · Rs ' + fine + '</span>'
          : '<span class="status ok">Due ' + fmtDate(l.due) + '</span>';
        return '<tr><td><b>' + esc(book ? book.title : l.bookId) + '</b></td>' +
          '<td>' + esc(member ? member.name : l.memberId) + '<br><span class="muted small">' + esc(l.memberId) + '</span></td>' +
          '<td>' + fmtDate(l.issued) + '</td><td>' + fmtDate(l.due) + '</td><td>' + status + '</td>' +
          '<td><button class="mini-btn primary" data-return="' + l.id + '">Return</button></td></tr>';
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

  $('reset-data').addEventListener('click', function () {
    if (!window.confirm('Reset the library to the original seed data? Your changes will be lost.')) return;
    state = S.resetState();
    refresh();
    window.showToast('Demo data reset.');
  });

  refresh();
})();
