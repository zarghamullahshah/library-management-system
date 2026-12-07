/* Landing page for Sahiwal Public Library.
   The numbers in the HTML are the real seed figures; this script
   recomputes them from the store and keeps the page honest if the
   catalogue ever changes. */

(function () {
  'use strict';
  var S = window.LibraryStore;
  var state = S.loadState();
  var stats = S.libraryStats(state, S.todayISO());
  var cats = S.categoryStats(state, S.todayISO());

  /* Hero + stats band: same figures as the HTML fallback text. */
  function setCount(id, value) {
    var el = document.getElementById(id);
    if (el) {
      el.setAttribute('data-count', String(value));
      el.textContent = String(value);
    }
  }
  setCount('stat-titles', stats.titles);
  setCount('stat-copies', stats.copies);
  setCount('stat-members', stats.borrowing); /* members with books out, not all members */
  setCount('stat-issued', stats.issued);

  /* Overdue line under the hero stats. */
  var overdueEl = document.getElementById('overdue-line');
  if (overdueEl) {
    overdueEl.textContent = S.plural(stats.overdue, 'book') +
      ' overdue today · Rs ' + stats.finesOutstanding + ' in fines outstanding · Rs ' +
      stats.finesCollected + ' in fines collected so far';
  }

  /* Category cards: titles, copies and copies on the shelf. */
  cats.forEach(function (c) {
    var el = document.querySelector('[data-cat="' + c.id + '"] .cat-count');
    if (el) {
      el.textContent = c.titles + ' titles · ' + c.copies + ' copies · ' + c.onShelf + ' on the shelf';
    }
  });

  /* "On the shelves now" — a fixed featured set, so the list matches
     the HTML fallback exactly when JS runs. */
  var shelfEl = document.getElementById('shelf-list');
  if (shelfEl) {
    var featured = ['b01', 'b05', 'b14', 'b09', 'b17', 'b21'].map(function (id) {
      return S.bookById(state.books, id);
    }).filter(Boolean);
    shelfEl.innerHTML = featured.map(function (b) {
      return '<li><b>' + escapeHtml(b.title) + '</b> — ' + escapeHtml(b.author) +
        ' <span>' + S.availableCopies(state, b.id) + ' of ' + b.copies + ' on the shelf</span></li>';
    }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
})();
