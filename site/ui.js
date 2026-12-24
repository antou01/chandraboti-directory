(function () {
  "use strict";
  var bn = function (n) { return String(n).replace(/\d/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); };

  // পাতা ভাগ: state.page ও state.pageSize ব্যবহার করে
  window.pageSlice = function (list, state) {
    var pages = Math.max(1, Math.ceil(list.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), pages);
    var from = (state.page - 1) * state.pageSize;
    return list.slice(from, from + state.pageSize);
  };

  window.renderPager = function (anchor, total, state, onChange) {
    var old = anchor.parentNode.querySelector(".pager");
    if (old) old.remove();
    if (total <= 10) return;
    var pages = Math.ceil(total / state.pageSize);
    var sizes = state.sizes || [10, 20];
    var p = state.page;
    var from = Math.max(1, Math.min(p - 1, pages - 2));
    var nums = [];
    for (var i = from; i <= Math.min(pages, from + 2); i++) nums.push(i);
    if (nums[0] > 1) nums = (nums[0] > 2 ? [1, 0] : [1]).concat(nums);
    var last = nums[nums.length - 1];
    if (last < pages) nums = nums.concat(last < pages - 1 ? [0, pages] : [pages]);
    var pageBtn = function (to, label, name, off) {
      return '<button type="button" class="page-btn' + (to === p && !name ? " active" : "") + '" data-page="' + to + '"' +
        (name ? ' aria-label="' + name + '"' : "") + (to === p && !name ? ' aria-current="page"' : "") + (off ? " disabled" : "") + ">" + label + "</button>";
    };
    var nav = document.createElement("nav");
    nav.className = "pager";
    nav.setAttribute("aria-label", "পাতা");
    nav.innerHTML =
      pageBtn(p - 1, "‹", "আগের পাতা", p <= 1) +
      nums.map(function (n) { return n ? pageBtn(n, bn(n)) : '<span class="page-gap">…</span>'; }).join("") +
      pageBtn(p + 1, "›", "পরের পাতা", p >= pages) +
      '<select class="sort-select" aria-label="প্রতি পাতায় কতজন">' +
      sizes.map(function (n) { return '<option value="' + n + '"' + (n === state.pageSize ? " selected" : "") + ">" + bn(n) + " জন করে</option>"; }).join("") +
      "</select>";
    var go = function () {
      onChange();
      var top = anchor.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: top, behavior: "smooth" });
    };
    nav.addEventListener("click", function (e) {
      var b = e.target.closest("[data-page]");
      if (!b) return;
      state.page = Number(b.getAttribute("data-page"));
      go();
    });
    nav.querySelector("select").addEventListener("change", function (e) {
      state.pageSize = Number(e.target.value);
      state.page = 1;
      go();
    });
    anchor.parentNode.insertBefore(nav, anchor.nextSibling);
  };

  // উপরে ফিরে যাওয়ার বাটন
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "to-top";
  btn.setAttribute("aria-label", "উপরে যান");
  btn.title = "উপরে যান";
  btn.innerHTML =
    '<svg viewBox="0 0 56 56" aria-hidden="true">' +
    '<circle class="ring-bg" cx="28" cy="28" r="25"/>' +
    '<circle class="ring" cx="28" cy="28" r="25" pathLength="100"/>' +
    '<path class="chev" d="M19 28l9-9 9 9"/>' +
    '<path class="river" d="M18 36q5-4 10 0t10 0"/></svg>';
  btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(btn);
  var sync = function () {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    btn.classList.toggle("show", window.scrollY > 500);
    btn.style.setProperty("--p", max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
  };
  window.addEventListener("scroll", sync, { passive: true });
  sync();

  // ফুটারে তিন স্থাপনা, নরসুন্দার ঢেউয়ের উপর এক লাইন আর্টে
  var footer = document.querySelector(".site-footer");
  if (footer) {
    var scene = document.createElement("div");
    scene.className = "footer-scene";
    scene.setAttribute("aria-hidden", "true");
    scene.innerHTML =
      '<div class="scene-marks">' +
      ["chandrabati", "shahidi-masjid", "pagla-masjid-line"].map(function (n) { return '<img src="assets/landmarks/' + n + '.svg" alt="" />'; }).join("") +
      '</div><div class="scene-river"></div>';
    footer.insertBefore(scene, footer.firstChild);
  }

  // হিরোর বড় লোগো স্ক্রলের সাথে ছোট হয়ে হেডারে উঠে যায়
  var big = document.querySelector(".hero-logo");
  var small = document.querySelector(".navbar .nav-logo");
  if (big && small) {
    document.body.classList.add("logo-fly");
    var fly = function () {
      var b = big.getBoundingClientRect();
      var slot = small.parentNode.getBoundingClientRect();
      if (!b.width || !small.offsetWidth) return;
      var sx = slot.left + slot.width / 2, sy = slot.top + slot.height / 2;
      var bx = b.left + b.width / 2, by = b.top + b.height / 2;
      var total = by + window.scrollY - sy;
      var p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 1;
      var scale = 1 + (b.width / small.offsetWidth - 1) * (1 - p);
      small.style.transform = "translate(" + (bx - sx) * (1 - p) + "px," + Math.max(0, by - sy) + "px) scale(" + scale + ")";
    };
    window.addEventListener("scroll", fly, { passive: true });
    window.addEventListener("resize", fly);
    window.addEventListener("load", fly);
    big.addEventListener("load", fly);
    small.addEventListener("load", fly);
    fly();
  }
})();
