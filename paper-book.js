(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var dash = "\u2014";
  function num(x, d) {
    if (x == null || isNaN(x)) return dash;
    d = d == null ? 2 : d;
    return Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function px(x) {
    if (x == null || isNaN(x)) return dash;
    var a = Math.abs(x);
    var d = a < 1 ? 4 : (Math.abs(x * 100 - Math.round(x * 100)) > 1e-9 ? 4 : 2);
    return "$" + num(x, d);
  }
  function usd(x, sign) {
    if (x == null || isNaN(x)) return dash;
    var s = (x < 0 ? "\u2212$" : (sign && x > 0 ? "+$" : "$")) + num(Math.abs(x), 2);
    return s;
  }
  function pct(x, sign) {
    if (x == null || isNaN(x)) return dash;
    return (x < 0 ? "\u2212" : (sign && x > 0 ? "+" : "")) + num(Math.abs(x), 2) + "%";
  }
  function pp(x) {
    if (x == null || isNaN(x)) return dash;
    return (x < 0 ? "\u2212" : (x > 0 ? "+" : "")) + num(Math.abs(x), 2) + " pts";
  }
  function cls(x) { return x == null ? "" : x > 0 ? "up" : x < 0 ? "down" : ""; }
  function date(s) {
    if (!s) return dash;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return esc(s);
    var mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m[2] - 1];
    return (+m[3]) + " " + mon + " " + m[1];
  }
  function card(k, v, s, c) {
    return '<div class="pb-card"><div class="k">' + k + '</div><div class="v ' + (c || "") + '">' + v + '</div>' +
      (s ? '<div class="s">' + s + "</div>" : "") + "</div>";
  }
  function table(cols, rows) {
    if (!rows.length) return '<p class="pb-empty">None.</p>';
    var h = '<table><thead><tr>' + cols.map(function (c, i) {
      return '<th class="' + (c.num ? "num " : "") + (c.hide ? "hidem " : "") + (i === 0 ? "tk" : "") + '">' + esc(c.h) + "</th>";
    }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) {
      h += "<tr>" + cols.map(function (c, i) {
        var v = c.f(r);
        return '<td class="' + (c.num ? "num " : "") + (c.wrap ? "wrap " : "") + (c.hide ? "hidem " : "") + (i === 0 ? "tk " : "") + (c.cls ? c.cls(r) : "") + '">' + v + "</td>";
      }).join("") + "</tr>";
    });
    return '<p class="pb-hint">Swipe sideways to see all columns.</p>' + h + "</tbody></table>";
  }
  var lot = function (r) { return r.id ? '<span class="lot">' + esc(r.id) + "</span>" : ""; };

  function render(d) {
    var s = d.summary || {};
    $("pb-updated").textContent = "Last updated " + (d.last_updated_ist || dash) +
      (s.inception_date ? " \u00b7 Inception " + date(s.inception_date).replace(/&[^;]+;/g, "") : "");
    var cards = "";
    cards += card("Total Equity", usd(s.total_equity_usd), "Started at " + usd(s.starting_capital_usd));
    cards += card("Total P&amp;L", usd(s.total_pnl_usd, true), pct(s.total_pnl_pct, true) + " since inception", cls(s.total_pnl_usd));
    cards += card("Cash", usd(s.cash_usd), s.resting_orders != null ? s.resting_orders + " resting order" + (s.resting_orders === 1 ? "" : "s") : "");
    cards += card("Lots", (s.open_lots != null ? s.open_lots : dash) + " open", (s.closed_lots != null ? s.closed_lots : dash) + " closed");
    cards += card("Book vs SPY", pp(s.book_vs_spy_to_date_pp),
      "Book " + pct(s.total_pnl_pct, true) + " \u00b7 SPY " + pct(s.spy_to_date_pct, true) +
      (s.spy_as_of ? " (SPY to " + date(s.spy_as_of) + " close)" : ""), cls(s.book_vs_spy_to_date_pp));
    $("pb-cards").innerHTML = cards;

    $("open-table").innerHTML = table([
      { h: "Ticker", f: function (r) { return esc(r.ticker) + (r.name && r.name !== r.ticker ? '<span class="lot nm">' + esc(r.name) + '</span>' : '') + lot(r); } },
      { h: "Name", f: function (r) { return esc(r.name || dash); }, hide: 1 },
      { h: "Publication", f: function (r) { return esc(r.pub || dash); } },
      { h: "Entry Date", f: function (r) { return date(r.entry_date); } },
      { h: "Entry $", num: 1, f: function (r) { return px(r.entry_price); } },
      { h: "Live $", num: 1, f: function (r) { return px(r.live_price); } },
      { h: "Shares", num: 1, f: function (r) { return num(r.shares, 2); } },
      { h: "Value $", num: 1, f: function (r) { return usd(r.value_usd); } },
      { h: "P&L $", num: 1, f: function (r) { return usd(r.pnl_usd, true); }, cls: function (r) { return cls(r.pnl_usd); } },
      { h: "P&L %", num: 1, f: function (r) { return pct(r.pnl_pct, true); }, cls: function (r) { return cls(r.pnl_pct); } },
      { h: "Stop $", num: 1, f: function (r) { return px(r.stop_price); } },
      { h: "% Above Stop", num: 1, f: function (r) { return r.pct_above_stop == null ? dash : num(r.pct_above_stop, 1) + "%"; } },
      { h: "Stop Rule", wrap: 1, f: function (r) { return esc(r.stop_rule || dash); } }
    ], d.open_positions || []);

    $("orders-table").innerHTML = table([
      { h: "Ticker", f: function (r) { return esc(r.ticker) + (r.name ? '<span class="lot">' + esc(r.name) + "</span>" : ""); } },
      { h: "Publication", f: function (r) { return esc(r.pub || dash); } },
      { h: "Action", f: function (r) { return esc(r.action || dash); } },
      { h: "Limit $", num: 1, f: function (r) { return px(r.limit_price); } },
      { h: "Allocation $", num: 1, f: function (r) { return usd(r.alloc_usd); } },
      { h: "Signal Date", f: function (r) { return date(r.signal_date); } },
      { h: "Stop Rule", wrap: 1, f: function (r) { return esc(r.stop_rule || dash); } },
      { h: "Note", wrap: 1, f: function (r) { return esc(r.note || dash); } }
    ], d.resting_orders || []);

    $("closed-table").innerHTML = table([
      { h: "Ticker", f: function (r) { return esc(r.ticker) + lot(r); } },
      { h: "Publication", f: function (r) { return esc(r.pub || dash); } },
      { h: "Entry Date", f: function (r) { return date(r.entry_date); } },
      { h: "Entry $", num: 1, f: function (r) { return px(r.entry_price); } },
      { h: "Exit Date", f: function (r) { return date(r.exit_date); } },
      { h: "Exit $", num: 1, f: function (r) { return px(r.exit_price); } },
      { h: "Realized P&L $", num: 1, f: function (r) { return usd(r.pnl_usd, true); }, cls: function (r) { return cls(r.pnl_usd); } },
      { h: "Realized P&L %", num: 1, f: function (r) { return pct(r.pnl_pct, true); }, cls: function (r) { return cls(r.pnl_pct); } },
      { h: "Exit Reason", wrap: 1, f: function (r) { return esc(r.reason || dash); } }
    ], d.closed_trades || []);

    var w = d.weekly_scorecard;
    if (!w) { $("weekly").innerHTML = '<p class="pb-empty">No weekly scorecard yet.</p>'; return; }
    var wkVs = (w.book_week_pct != null && w.spy_week_pct != null) ? Math.round((w.book_week_pct - w.spy_week_pct) * 100) / 100 : null;
    var tdVs = (w.book_to_date_pct != null && w.spy_to_date_pct != null) ? Math.round((w.book_to_date_pct - w.spy_to_date_pct) * 100) / 100 : null;
    var h = '<div class="pb-wk-head">' +
      card("Week Ending", date(w.week_ending), "US close") +
      card("Week: Book vs SPY", pp(wkVs), "Book " + pct(w.book_week_pct, true) + " (" + usd(w.book_week_usd, true) + ") \u00b7 SPY " + pct(w.spy_week_pct, true) +
        (w.spy_week_total_return_pct != null ? " price, " + pct(w.spy_week_total_return_pct, true) + " total return" : ""), cls(wkVs)) +
      card("Since Inception: Book vs SPY", pp(tdVs), "Book " + pct(w.book_to_date_pct, true) + " \u00b7 SPY " + pct(w.spy_to_date_pct, true), cls(tdVs)) +
      "</div>";
    h += '<div class="pb-scroll">' + table([
      { h: "Group", f: function (r) { return esc(r.kind); } },
      { h: "Name", f: function (r) { return esc(r.name); } },
      { h: "Trades", num: 1, f: function (r) { return esc(r.n); } },
      { h: "Open / Closed", num: 1, f: function (r) { return esc(r.open) + " / " + esc(r.closed); } },
      { h: "Week %", num: 1, f: function (r) { return pct(r.wk_ret, true); }, cls: function (r) { return cls(r.wk_ret); } },
      { h: "Week vs SPY", num: 1, f: function (r) { return pp(r.wk_vs_spy); }, cls: function (r) { return cls(r.wk_vs_spy); } },
      { h: "Since Start %", num: 1, f: function (r) { return pct(r.ret, true); }, cls: function (r) { return cls(r.ret); } },
      { h: "Since Start vs SPY", num: 1, f: function (r) { return pp(r.vs_spy); }, cls: function (r) { return cls(r.vs_spy); } },
      { h: "P&L $", num: 1, f: function (r) { return usd(r.pnl, true); }, cls: function (r) { return cls(r.pnl); } },
      { h: "Win %", num: 1, f: function (r) { return r.win == null ? dash : num(r.win, 1) + "%"; } },
      { h: "Profit Factor", num: 1, f: function (r) { return num(r.pf, 2); } }
    ], w.rows || []) + "</div>";
    if ((w.changes || []).length) {
      h += '<p class="pb-sub">Changes at this review</p><ul class="pb-list">' + w.changes.map(function (c) {
        return "<li><b>" + esc(c.ticker) + "</b> (" + esc(c.id) + "): " + esc(c.change) + (c.reason ? " \u2014 " + esc(c.reason) : "") + "</li>";
      }).join("") + "</ul>";
    }
    if ((w.closed_this_week || []).length) {
      h += '<p class="pb-sub">Closed this week</p><ul class="pb-list">' + w.closed_this_week.map(function (c) {
        return "<li><b>" + esc(c[1]) + "</b> (" + esc(c[0]) + "): " + usd(c[2], true) + "</li>";
      }).join("") + "</ul>";
    }
    $("weekly").innerHTML = h;
  }

  // tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.pb-tabs [role="tab"]'));
  function select(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false");
      $(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (history.replaceState) history.replaceState(null, "", "#" + t.id.replace("tab-", ""));
  }
  tabs.forEach(function (t) { t.addEventListener("click", function () { select(t); }); });
  var hash = (location.hash || "").replace("#", "");
  var initial = tabs.filter(function (t) { return t.id === "tab-" + hash; })[0];
  if (initial) select(initial);

  fetch("paper-book.json?t=" + Date.now(), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () { $("pb-error").hidden = false; $("pb-updated").textContent = ""; });
})();
