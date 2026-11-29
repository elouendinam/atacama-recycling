(function () {
  var T = window.T || {}, ROOT = window.ROOT || "";
  var KEY = "atacama-aud", CART = "atacama-cart";
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function num(n, d) { return n.toLocaleString(T.locale, { maximumFractionDigits: d || 0 }); }
  function clp(n) { return "$ " + Math.round(n).toLocaleString("es-CL"); }
  function $(id) { return document.getElementById(id); }

  /* ---------- header: transparent over the photo, solid after scrolling ---------- */
  var top = $("top");
  function onScroll() { top.classList.toggle("solid", window.scrollY > 60); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- phone menu ---------- */
  var menuBtn = top.querySelector(".menu-btn");
  function closeMenu() { top.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = top.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  top.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("click", function (e) { if (!top.contains(e.target)) closeMenu(); });


  /* ---------- instagram phone: open a post, like it, tilt with the mouse ---------- */
  var phone = $("phone"), post = $("igPost");
  if (phone && post) {
    phone.querySelectorAll(".ig-cell").forEach(function (cell) {
      cell.addEventListener("click", function () {
        $("igPostImg").src = cell.querySelector("img").src;
        $("igPostCap").textContent = cell.dataset.cap;
        var like = post.querySelector(".ig-like"); like.setAttribute("aria-pressed", "false");
        post.hidden = false;
      });
    });
    post.querySelector(".ig-back").addEventListener("click", function () { post.hidden = true; });
    post.querySelector(".ig-like").addEventListener("click", function () {
      this.setAttribute("aria-pressed", String(this.getAttribute("aria-pressed") !== "true"));
    });
    $("igPostImg").addEventListener("dblclick", function () { post.querySelector(".ig-like").setAttribute("aria-pressed", "true"); });
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      phone.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = phone.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        phone.style.transform = "perspective(900px) rotateY(" + (x * 12) + "deg) rotateX(" + (-y * 10) + "deg)";
      });
      phone.addEventListener("pointerleave", function () { phone.style.transform = ""; });
    }
  }

  /* ---------- audience switch ---------- */
  var aud = get(KEY) === "business" ? "business" : "private";
  function setAud(a) {
    aud = a; put(KEY, a);
    document.querySelectorAll("[data-aud]").forEach(function (el) { el.hidden = el.dataset.aud !== a; });
    document.querySelectorAll("[data-set]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.set === a)); });
    setupCalc();
  }
  document.querySelectorAll("[data-set]").forEach(function (b) {
    b.addEventListener("click", function () { setAud(b.dataset.set); });
  });
  document.querySelectorAll("[data-goto]").forEach(function (a) {
    a.addEventListener("click", function () { setAud(a.dataset.goto); });
  });

  /* ---------- reservation list (private) ---------- */
  var cart = {};
  try { cart = JSON.parse(get(CART) || "{}") || {}; } catch (e) { cart = {}; }
  var lines = $("lines"), reserved = $("reserved");
  function render() {
    var ids = Object.keys(cart).filter(function (k) { return cart[k].q > 0; }), sum = 0;
    lines.innerHTML = "";
    ids.forEach(function (id) {
      var it = cart[id], btn = document.querySelector('.add[data-id="' + id + '"]');
      var name = btn ? btn.dataset.name : it.n;
      sum += it.q * it.p;
      var li = document.createElement("li");
      li.innerHTML = '<span></span><span class="q"><button type="button">−</button><b></b><button type="button">+</button></span>';
      li.firstChild.textContent = name;
      li.querySelector("b").textContent = it.q;
      var bs = li.querySelectorAll("button");
      bs[0].setAttribute("aria-label", T.remove); bs[1].setAttribute("aria-label", T.addone);
      bs[0].onclick = function () { it.q--; if (it.q <= 0) delete cart[id]; save(); };
      bs[1].onclick = function () { it.q++; save(); };
      lines.appendChild(li);
    });
    var has = ids.length > 0;
    $("empty").hidden = has; $("totalRow").hidden = !has; $("reserve").hidden = !has;
    $("total").textContent = clp(sum);
    document.querySelectorAll(".add[data-id]").forEach(function (b) {
      if (!b.dataset.label) b.dataset.label = b.textContent;
      var on = cart[b.dataset.id] && cart[b.dataset.id].q > 0;
      b.classList.toggle("done", !!on);
      b.textContent = on ? T.added + " ×" + cart[b.dataset.id].q : b.dataset.label;
    });
  }
  function save() { put(CART, JSON.stringify(cart)); reserved.hidden = true; render(); }
  document.querySelectorAll(".add[data-id]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.dataset.id;
      cart[id] = cart[id] || { n: b.dataset.name, p: +b.dataset.price, q: 0 };
      cart[id].q++; save();
    });
  });
  $("reserve").addEventListener("click", function () { reserved.hidden = false; });
  render();

  /* ---------- quote form (business) ---------- */
  var qt = $("quoteText"), service = $("q-service");
  document.querySelectorAll("[data-quote]").forEach(function (b) {
    b.addEventListener("click", function () { service.value = b.dataset.quote; $("q-org").focus(); });
  });
  $("quote").addEventListener("submit", function (e) {
    e.preventDefault();
    var org = $("q-org");
    if (!org.value.trim()) { org.focus(); org.placeholder = T.q_need; return; }
    qt.textContent = T.q_head +
      "\n" + T.q_org + ": " + org.value.trim() +
      "\n" + T.q_service + ": " + service.options[service.selectedIndex].text +
      "\n" + T.q_qty + ": " + ($("q-qty").value.trim() || "–") +
      "\n" + T.q_msg + ": " + ($("q-msg").value.trim() || "–");
    $("quoteOk").hidden = false;
  });
  $("copyQuote").addEventListener("click", function () {
    var btn = this;
    function fallback() {
      var r = document.createRange(); r.selectNodeContents(qt);
      var s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = T.selected;
    }
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(qt.textContent).then(function () { btn.textContent = T.copied; }, fallback);
  });

  /* ---------- impact calculator ---------- */
  var range = $("amount"), outs = $("outs");
  var cfg = {
    private: { label: T.c_p_label, unit: "kg", min: 1, max: 40, step: 1 },
    business: { label: T.c_b_label, unit: "t", min: 5, max: 2000, step: 5 }
  };
  var vals = { private: 10, business: 120 };
  function setupCalc() {
    var c = cfg[aud];
    $("amountLabel").textContent = c.label;
    $("amountUnit").textContent = c.unit;
    $("minL").textContent = num(c.min) + " " + c.unit;
    $("maxL").textContent = num(c.max) + " " + c.unit;
    range.min = c.min; range.max = c.max; range.step = c.step; range.value = vals[aud];
    calc();
  }
  function calc() {
    var v = +range.value; vals[aud] = v;
    $("amountVal").textContent = num(v);
    var kg = aud === "business" ? v * 1000 : v;
    var pieces = kg * 0.45 / 0.3, m2 = kg * 0.40 / 1.8, litres = kg * 0.15 * 0.28, homes = m2 / 90;
    var items = aud === "private" ? [
      ["hl", num(pieces), T.o_pieces],
      ["", num(m2, 1) + " m²", T.o_m2],
      ["", num(litres, 1) + " L", T.o_l.replace("{h}", num(litres * 3))],
      ["", num(kg) + " kg", T.o_kg]
    ] : [
      ["hl", clp(v * 85000), T.o_fee],
      ["", num(m2) + " m²", T.o_m2b],
      ["", num(homes) + " " + T.homes, T.o_homes],
      ["", num(litres) + " L", T.o_lb]
    ];
    outs.innerHTML = "";
    items.forEach(function (i) {
      var d = document.createElement("div");
      d.className = "out " + i[0];
      d.innerHTML = "<b></b><span></span>";
      d.firstChild.textContent = i[1]; d.lastChild.textContent = i[2];
      outs.appendChild(d);
    });
  }
  range.addEventListener("input", calc);

  /* ---------- team: photo from assets/img/team/<slug>.jpg, initials if missing ---------- */
  var team = [
    ["Viktoria Legin", "CEO"],
    ["Elouen Dinam", "CTO"],
    ["Henry Renz", "CTO"],
    ["Kai Königbauer", "Head of Sales"],
    ["Miriam Böhm", "Head of Marketing"],
    ["Francisca Silva", "Onsite Manager"],
    ["Juliana Morais", "Onsite Manager"]
  ];
  function slug(n) {
    return n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-");
  }
  var list = $("team-list");
  team.forEach(function (m) {
    var el = document.createElement("div");
    el.className = "member";
    el.innerHTML = '<div class="photo"><img alt="" loading="lazy"></div><b></b><span></span>';
    var img = el.querySelector("img"), box = el.querySelector(".photo");
    img.alt = m[0];
    img.onerror = function () {
      box.innerHTML = '<span class="ini" aria-hidden="true"></span>';
      box.firstChild.textContent = m[0].split(" ").map(function (p) { return p[0]; }).join("");
      box.title = T.photo_soon;
    };
    var path = "assets/img/team/" + slug(m[0]) + ".jpg";
    if (window.IMG && !window.IMG[path]) img.onerror();   /* single-file preview without this photo */
    else img.src = (window.IMG && window.IMG[path]) || ROOT + path;
    el.querySelector(":scope > b").textContent = m[0];
    el.querySelector(":scope > span").textContent = m[1];
    list.appendChild(el);
  });

  setAud(aud);
})();
