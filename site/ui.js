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
    var nav = document.createElement("nav");
    nav.className = "pager";
    nav.setAttribute("aria-label", "পাতা");
    nav.innerHTML =
      '<button type="button" class="btn btn-outline btn-sm" data-go="-1"' + (state.page <= 1 ? " disabled" : "") + ">← আগের</button>" +
      '<span class="pager-info">পাতা ' + bn(state.page) + " / " + bn(pages) + "</span>" +
      '<button type="button" class="btn btn-outline btn-sm" data-go="1"' + (state.page >= pages ? " disabled" : "") + ">পরের →</button>" +
      '<select class="sort-select" aria-label="প্রতি পাতায় কতজন">' +
      [10, 20].map(function (n) { return '<option value="' + n + '"' + (n === state.pageSize ? " selected" : "") + ">" + bn(n) + " জন করে</option>"; }).join("") +
      "</select>";
    var go = function () {
      onChange();
      var top = anchor.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: top, behavior: "smooth" });
    };
    nav.addEventListener("click", function (e) {
      var b = e.target.closest("[data-go]");
      if (!b) return;
      state.page += Number(b.getAttribute("data-go"));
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
  btn.textContent = "↑";
  btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(btn);
  var sync = function () { btn.classList.toggle("show", window.scrollY > 500); };
  window.addEventListener("scroll", sync, { passive: true });
  sync();
})();
