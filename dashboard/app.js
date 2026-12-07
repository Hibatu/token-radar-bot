// Token Radar's dashboard: one page, three views, no network. The data arrives as
// window.RADAR from ../data.js, and every view is rendered from it here.

(function () {
  'use strict';
  var D = window.RADAR;
  if (!D || !D.rows) {
    document.getElementById('meta').textContent = 'No radar data loaded.';
    return;
  }

  var $ = function (id) { return document.getElementById(id); };

  /** $1,234,567, or $1.23B / $456.7M for the big figures. */
  function money(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  /** +12.3% in green, -4.1% in red, — when the snapshot carries none. */
  function pct(n) {
    if (n === null || n === undefined) return '—';
    var s = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
    return s;
  }

  function pctClass(n) {
    if (n === null || n === undefined) return '';
    return n > 0 ? 'pos' : n < 0 ? 'neg' : '';
  }

  function age(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 365) return (n / 365).toFixed(1) + 'y';
    return n + 'd';
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---- header, stats, footer -------------------------------------------------
  $('meta').innerHTML =
    'Snapshot <b>' + esc(D.as_of) + '</b> · ' + esc(D.source) +
    ' · floor ' + money(D.floor_usd) + ' TVL · model <b>' + esc(D.model_version) + '</b>';
  $('foot').textContent =
    'Implied value is a model, not a price: TVL x the category comparable multiple x growth x maturity x chains. ' +
    'Farm plans are derived from each protocol\u2019s own record. Nothing here is financial advice.';

  var top = D.rows[0];
  $('stats').innerHTML =
    '<div class="stat"><div class="v">' + D.board_size + '</div><div class="k">protocols ranked</div></div>' +
    '<div class="stat"><div class="v">' + D.watchlist_size + '</div><div class="k">on the watchlist</div></div>' +
    '<div class="stat"><div class="v">' + D.early_size + '</div><div class="k">early finds below the floor</div></div>' +
    '<div class="stat"><div class="v">' + money(top ? top.implied_value_usd : 0) + '</div><div class="k">top implied value' + (top ? ' — ' + esc(top.name) : '') + '</div></div>' +
    '<div class="stat"><div class="v">' + D.live_size + '</div><div class="k">live tokens, shown at market cap</div></div>';

  // ---- tabs ------------------------------------------------------------------
  var views = { board: $('board-view'), live: $('live-view'), method: $('method-view') };
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('#tabs button'));
  function showTab(name) {
    Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
    tabButtons.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === name); });
  }
  tabButtons.forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); });
  });

  // ---- board: filters and sorting --------------------------------------------
  var sortKey = 'rank';
  var sortDir = 1;
  var selectedSlug = null;

  function fillSelect(el, values) {
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v;
      o.textContent = v;
      el.appendChild(o);
    });
  }
  var categories = Array.from(new Set(D.rows.map(function (r) { return r.category || 'Uncategorized'; }))).sort();
  var chains = Array.from(new Set(D.rows.reduce(function (a, r) { return a.concat(r.chains); }, []))).sort();
  fillSelect($('category'), categories);
  fillSelect($('chain'), chains);

  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('category').value;
    var chain = $('chain').value;
    var wl = $('watchlist-only').checked;
    var rows = D.rows.filter(function (r) {
      if (wl && !r.watchlist) return false;
      if (cat && (r.category || 'Uncategorized') !== cat) return false;
      if (chain && r.chains.indexOf(chain) === -1) return false;
      if (q && (r.name + ' ' + r.slug).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var dir = sortDir;
    rows.sort(function (a, b) {
      var x = a[sortKey], y = b[sortKey];
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      if (typeof x === 'string') return dir * (x < y ? -1 : x > y ? 1 : 0);
      return dir * (x - y);
    });
    return rows;
  }

  function chainsShort(r) {
    if (r.chains.length === 0) return '—';
    if (r.chains.length <= 3) return esc(r.chains.join(', '));
    return esc(r.chains.slice(0, 3).join(', ')) + ' +' + (r.chains.length - 3) + ' more';
  }

  function renderBoard() {
    var rows = filtered();
    $('count').textContent = rows.length + ' of ' + D.rows.length + ' protocols' +
      ($('watchlist-only').checked ? ' (watchlist only)' : '') + '.';
    var html = '';
    rows.forEach(function (r) {
      html += '<tr data-slug="' + esc(r.slug) + '"' + (r.slug === selectedSlug ? ' class="selected"' : '') + '>' +
        '<td>' + r.rank + '</td>' +
        '<td>' + esc(r.name) + (r.watchlist ? '<span class="badge">Watchlist</span>' : '') + '</td>' +
        '<td>' + esc(r.category || 'Uncategorized') + '</td>' +
        '<td class="chains">' + chainsShort(r) + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + age(r.age_days) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td>' +
        '</tr>';
    });
    $('rows').innerHTML = html || '<tr><td colspan="8">No protocol matches the filter.</td></tr>';
    Array.prototype.forEach.call(document.querySelectorAll('#rows tr[data-slug]'), function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug')); });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('#board th[data-sort]'), function (th) {
    th.addEventListener('click', function () {
      var key = th.getAttribute('data-sort');
      if (sortKey === key) { sortDir = -sortDir; } else { sortKey = key; sortDir = key === 'rank' || key === 'name' || key === 'category' || key === 'chains' ? 1 : -1; }
      renderBoard();
    });
  });
  ['q', 'category', 'chain', 'watchlist-only'].forEach(function (id) {
    $(id).addEventListener(id === 'q' ? 'input' : 'change', renderBoard);
  });

  // ---- detail ----------------------------------------------------------------
  function openDetail(slug) {
    var r = null;
    for (var i = 0; i < D.rows.length; i++) if (D.rows[i].slug === slug) { r = D.rows[i]; break; }
    if (!r) return;
    selectedSlug = slug;
    showTab('board');
    var steps = r.farm_steps.map(function (s) {
      return '<li>' + esc(s) + '</li>';
    }).join('');
    $('detail').innerHTML =
      '<button type="button" class="close" id="detail-close">Close</button>' +
      '<h2>' + esc(r.name) + (r.watchlist ? '<span class="badge">Watchlist</span>' : '') + '</h2>' +
      '<p class="lead">Rank ' + r.rank + ' of ' + D.rows.length + ' · ' + esc(r.category || 'Uncategorized') + ' · ' + esc(r.chains.join(', ') || '—') + ' · ' + (r.age_days === null ? 'listing date unknown' : 'listed ' + age(r.age_days) + ' ago') + '</p>' +
      '<div class="facts">' +
      '<div class="fact"><div class="v">' + money(r.implied_value_usd) + '</div><div class="k">implied value</div></div>' +
      '<div class="fact"><div class="v">' + money(r.tvl_usd) + '</div><div class="k">TVL</div></div>' +
      '<div class="fact"><div class="v ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</div><div class="k">TVL, 7 days</div></div>' +
      '<div class="fact"><div class="v">' + (r.multiple ? r.multiple.toFixed(3) + 'x' : '—') + '</div><div class="k">comparable multiple (' + r.comparables + ' live)</div></div>' +
      '</div>' +
      '<h3>How the model gets there</h3>' +
      '<table><tbody>' +
      '<tr><td>Base: TVL x multiple</td><td class="num">' + money(r.tvl_usd) + ' x ' + r.multiple.toFixed(3) + ' = ' + money(r.base_usd) + '</td></tr>' +
      '<tr><td>Growth multiplier (7d, weighted 0.6)</td><td class="num">x ' + r.growth_multiplier.toFixed(3) + '</td></tr>' +
      '<tr><td>Maturity multiplier (' + (r.age_days === null ? 'age unknown, median ' + D.unknown_age_days + 'd' : age(r.age_days)) + ')</td><td class="num">x ' + r.maturity_multiplier.toFixed(3) + '</td></tr>' +
      '<tr><td>Chain multiplier (' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + ')</td><td class="num">x ' + r.chain_multiplier.toFixed(3) + '</td></tr>' +
      '<tr><td><b>Implied value</b></td><td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>' +
      '</tbody></table>' +
      '<h3>Farm plan</h3>' +
      '<ol>' + steps + '</ol>';
    $('detail').hidden = false;
    $('detail-close').addEventListener('click', function () {
      $('detail').hidden = true;
      selectedSlug = null;
      renderBoard();
    });
    renderBoard();
    $('detail').scrollIntoView({ block: 'start' });
  }

  // ---- live view ---------------------------------------------------------------
  var liveHtml = '';
  D.live.forEach(function (r) {
    liveHtml += '<tr><td>' + esc(r.name) + '</td>' +
      '<td>' + esc(r.category || 'Uncategorized') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num"><b>' + money(r.mcap_usd) + '</b></td>' +
      '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td></tr>';
  });
  $('live-rows').innerHTML = liveHtml;

  // ---- method view -------------------------------------------------------------
  var multHtml = '';
  D.multiples.forEach(function (m) {
    multHtml += '<tr><td>' + esc(m.category) + '</td><td class="num">' + m.multiple.toFixed(3) + 'x</td><td class="num">' + m.comparables + '</td></tr>';
  });
  multHtml += '<tr><td><b>Global (fallback)</b></td><td class="num"><b>' + D.global_multiple.toFixed(3) + 'x</b></td><td class="num">—</td></tr>';
  $('multiple-rows').innerHTML = multHtml;

  // ---- hash routing: #detail=<slug>, #filter=category:<name>, #q=<text> --------
  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    var parts = h.split('&');
    var hasDetail = false;
    parts.forEach(function (part) {
      var kv = part.split('=');
      var key = kv[0], val = kv[1] ? decodeURIComponent(kv[1]) : '';
      if (key === 'detail' && val) { hasDetail = true; openDetail(val); }
      if (key === 'filter' && val.indexOf('category:') === 0) {
        var cat = val.slice('category:'.length);
        if (categories.indexOf(cat) !== -1) { $('category').value = cat; }
      }
      if (key === 'q' && val) { $('q').value = val; }
    });
    if (!hasDetail && !$('detail').hidden) {
      $('detail').hidden = true;
      selectedSlug = null;
      window.scrollTo(0, 0);
      renderBoard();
    }
  }
  window.addEventListener('hashchange', function () { readHash(); renderBoard(); });

  readHash();
  renderBoard();
})();
