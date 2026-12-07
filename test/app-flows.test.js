/* Sahiwal Public Library — app flow tests.
   Loads js/common.js and js/app.js against a minimal DOM stub and
   drives the real Add-a-book and Register-a-member submit handlers,
   so the flows are exercised end to end (form -> store -> render),
   not just at the store level. Run: node --test test/app-flows.test.js */

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

/* ---------- Minimal DOM stub ---------- */

class El {
  constructor(id) {
    this.id = id || '';
    this.value = '';
    this.defaultValue = '';
    this._text = '';
    this._html = '';
    this.style = {};
    this.options = [];
    this._listeners = {};
    this._fields = [];
    this._attrs = {};
    this._classes = new Set();
    this.classList = {
      add: (c) => { this._classes.add(c); },
      remove: (c) => { this._classes.delete(c); },
      contains: (c) => this._classes.has(c)
    };
  }
  get textContent() { return this._text; }
  /* A real DOM coerces textContent to a string; the app assigns
     numbers (KPIs), so the stub must too. */
  set textContent(v) { this._text = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); }
  setAttribute(name, value) { this._attrs[name] = String(value); }
  getAttribute(name) { return this._attrs[name] || null; }
  addEventListener(type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  }
  dispatch(type, ev) {
    (this._listeners[type] || []).forEach((fn) => fn(ev));
  }
  querySelectorAll() { return []; }
  scrollIntoView() {}
  focus() {}
  reset() {
    this.value = this.defaultValue;
    this._fields.forEach((f) => { f.value = f.defaultValue; });
  }
}

const els = {};
function el(id) {
  if (!els[id]) els[id] = new El(id);
  return els[id];
}

const _mem = {};
global.localStorage = {
  getItem: (k) => (k in _mem ? _mem[k] : null),
  setItem: (k, v) => { _mem[k] = String(v); },
  removeItem: (k) => { delete _mem[k]; }
};
global.document = {
  getElementById: (id) => el(id),
  createElement: () => new El(),
  querySelectorAll: () => [],
  body: { prepend() {} },
  documentElement: { classList: { add() {} }, scrollHeight: 2000 }
};
global.window = {
  matchMedia: () => ({ matches: false }),
  addEventListener() {},
  innerHeight: 800
};
global.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
global.requestAnimationFrame = () => {};

const S = require('../js/store.js');
require('../js/common.js');
require('../js/app.js');

const toasts = [];
const origToast = window.showToast;
window.showToast = (msg) => { toasts.push(msg); origToast(msg); };

function submit(formId) {
  el(formId).dispatch('submit', {
    preventDefault() {},
    target: el(formId)
  });
}

/* The add-book form resets its fields after a successful submit. */
el('add-book-form')._fields = [el('add-title'), el('add-author'), el('add-cat'), el('add-copies')];
el('add-member-form')._fields = [el('add-name'), el('add-phone')];
el('add-copies').defaultValue = '1';

/* ---------- Flows ---------- */

test('catalogue renders a real cover per book: title, author, shelf colour', () => {
  const html = el('catalogue-body').innerHTML;
  assert.match(html, /class="book-cover"/);
  assert.match(html, /book-cover-title">The Kite Runner</);
  assert.match(html, /book-cover-author">Khaled Hosseini</);
  /* Fiction cloth colour comes from the store, per book. */
  assert.match(html, /--cover:#6b3a2a;--spine:#4e2a1e/);
  assert.match(html, /--cover:#1e5631;--spine:#153d22/); /* CSS exam prep */
  assert.doesNotMatch(html, /cover-tile/);
});

test('loans table never prints "1 days overdue"', () => {
  const html = el('loans-body').innerHTML;
  /* Raja Gidh, due 4 Dec: the overdue line moves with the real date,
     so compute it instead of hard-coding "1 day". */
  const days = S.daysBetween('2026-12-04', S.todayISO());
  assert.match(html, new RegExp(days + (days === 1 ? ' day' : ' days') + ' overdue · Rs ' + (days * 20)));
  assert.match(html, /days overdue/);
  /* \b so "11 days overdue" does not trip this check. */
  assert.doesNotMatch(html, /\b1 days overdue/);
});

test('add a book: it appears in the catalogue and the counts move', () => {
  /* A search is active that would hide the new book — the form
     must clear it, or the book never shows up in its own row. */
  el('search').value = 'ghalib';
  el('filter-cat').value = 'urdu';
  el('add-title').value = 'Test-Driven Development';
  el('add-author').value = 'Kent Beck';
  el('add-cat').value = 'nonfiction';
  el('add-copies').value = '2';

  submit('add-book-form');

  assert.equal(el('search').value, '');
  assert.equal(el('filter-cat').value, '');
  const html = el('catalogue-body').innerHTML;
  assert.match(html, /Test-Driven Development/);
  assert.match(html, /book-cover-title">Test-Driven Development</);
  assert.match(html, /book-cover-author">Kent Beck</);
  assert.match(html, /--cover:#2e5a6b/); /* non-fiction cloth */
  assert.match(el('kpi-sub').textContent, /25 titles · 63 copies/);
  assert.match(el('issue-book').innerHTML, /Test-Driven Development — Kent Beck \(2 available\)/);
  assert.equal(el('add-title').value, ''); /* the form resets */
  assert.equal(el('add-copies').value, '1');
  assert.ok(toasts.some((t) => t.includes('Added "Test-Driven Development"')));
});

test('add a book with no title is refused and changes nothing', () => {
  const before = el('catalogue-body').innerHTML;
  el('add-title').value = '   ';
  el('add-author').value = 'Nobody';
  el('add-cat').value = 'fiction';
  submit('add-book-form');
  assert.equal(el('catalogue-body').innerHTML, before);
  assert.match(el('kpi-sub').textContent, /25 titles/);
  assert.ok(toasts.some((t) => /required/.test(t)));
});

test('register a member: they appear in the register and can borrow', () => {
  el('add-name').value = 'Sara Malik';
  el('add-phone').value = '0313-4567890';
  submit('add-member-form');

  const html = el('members-body').innerHTML;
  assert.match(html, /LIB-1013/);
  assert.match(html, /Sara Malik/);
  assert.match(html, /0313-4567890/);
  assert.equal(el('kpi-members').textContent, '13');
  assert.match(el('issue-member').innerHTML, /LIB-1013 — Sara Malik/);
  assert.equal(el('add-name').value, ''); /* the form resets */
  assert.ok(toasts.some((t) => t.includes('Sara Malik joined as LIB-1013')));
});
