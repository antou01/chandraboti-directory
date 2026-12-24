// =====================================================================
// চন্দ্রাবতী পাবলিক ডিরেক্টরি - v3 (ডিপ-নেভি থিম, কার্ড ডিফল্ট ও স্টিকার ব্যাজ)
// নিরাপত্তা:
//   - শুধু public_members ভিউ (৯টি কলাম, approved) পড়া হয়; ফোন নম্বর নয়।
//   - নতুন তথ্য জমা সরাসরি members টেবিলে status='pending', needs_review=false
//     হিসেবে INSERT করা হয় (কোনো .select() ছাড়াই)।
//   - ডিসপ্লেতে রক্তের গ্রুপে আসল মাইনাস চিহ্ন (A−, O−), ডাটাবেস/ফিল্টারে ASCII (A-, O-)।
// =====================================================================

(function () {
  "use strict";

  const CFG = window.APP_CONFIG || {};
  const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  const BN_TO_EN = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

  const BLOOD_ORDER = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  // ABO / Rh লোহিত রক্তকণিকা সামঞ্জস্য (ASCII কী; ডিসপ্লেতে ইউনিকোড − ব্যবহৃত)
  const BLOOD_COMPAT = {
    "O-":  { donate: "সবাইকে (সর্বজনীন দাতা)", receive: "শুধু O−", tip: "সবাইকে দিতে পারে" },
    "O+":  { donate: "O+, A+, B+, AB+", receive: "O−, O+", tip: "O+, A+, B+, AB+" },
    "A-":  { donate: "A−, A+, AB−, AB+", receive: "O−, A−", tip: "A−, A+, AB−, AB+" },
    "A+":  { donate: "A+, AB+", receive: "O−, O+, A−, A+", tip: "A+, AB+" },
    "B-":  { donate: "B−, B+, AB−, AB+", receive: "O−, B−", tip: "B−, B+, AB−, AB+" },
    "B+":  { donate: "B+, AB+", receive: "O−, O+, B−, B+", tip: "B+, AB+" },
    "AB-": { donate: "AB−, AB+", receive: "O−, A−, B−, AB−", tip: "AB−, AB+" },
    "AB+": { donate: "শুধু AB+", receive: "সবাই থেকে (সর্বজনীন গ্রহীতা)", tip: "শুধু AB+" }
  };

  // কিশোরগঞ্জের ৪টি SVG লাইন আর্ট হরাইজন স্লট (ফাইল না থাকলে/placeholder হলে হাইড থাকে)
  const LANDMARK_FILES = [
    "assets/landmarks/chandrabati.svg",
    "assets/landmarks/pagla-masjid.svg",
    "assets/landmarks/shahidi-masjid.svg",
    "assets/landmarks/sholakia.svg"
  ];

  // ইনলাইন Lucide থিন-স্ট্রোক আইকনসমূহ
  const ICONS = {
    droplet: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>',
    gradCap: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg>',
    building: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>',
    calendar: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>'
  };

  // বাংলা বর্ণমালা কোলেটর (সব সর্ট ও ড্রপডাউনের জন্য)
  const bnCollator = new Intl.Collator("bn", { sensitivity: "base", numeric: true });

  // ৬টি সম্পূর্ণ কাল্পনিক ডেমো এন্ট্রি (ফোন নম্বর ছাড়া, ইংরেজি উচ্চারণের বাংলা বিভাগ)
  const DEMO_MEMBERS = [
    {
      id: "demo-1",
      name: "রাফি আহমেদ",
      name_bn: "রাফি আহমেদ",
      name_en: "Rafi Ahmed",
      blood_group: "B+",
      department_full: "ফিলোসফি",
      department_short: "PHIL",
      session: "2021-22",
      hall: "বিজয় একাত্তর হল"
    },
    {
      id: "demo-2",
      name: "তাসনিয়া করিম",
      name_bn: "তাসনিয়া করিম",
      name_en: "Tasnia Karim",
      blood_group: "A-",
      department_full: "পাবলিক অ্যাডমিনিস্ট্রেশন",
      department_short: "PA",
      session: "2020-21",
      hall: "বাংলাদেশ-কুয়েত মৈত্রী হল"
    },
    {
      id: "demo-3",
      name: "নাবিল হাসান",
      name_bn: "নাবিল হাসান",
      name_en: "Nabil Hasan",
      blood_group: "O+",
      department_full: "কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং",
      department_short: "CSE",
      session: "2022-23",
      hall: "ড. মুহম্মদ শহীদুল্লাহ হল"
    },
    {
      id: "demo-4",
      name: "মেহজাবিন ইসলাম",
      name_bn: "মেহজাবিন ইসলাম",
      name_en: "Mehjabin Islam",
      blood_group: "AB+",
      department_full: "ইংলিশ",
      department_short: "ENG",
      session: "2019-20",
      hall: "রোকেয়া হল"
    },
    {
      id: "demo-5",
      name: "সাজ্জাদ হোসেন",
      name_bn: "সাজ্জাদ হোসেন",
      name_en: "Sajjad Hossain",
      blood_group: "O-",
      department_full: "জাপানিজ স্টাডিজ",
      department_short: "JS",
      session: "2023-24",
      hall: "জগন্নাথ হল"
    },
    {
      id: "demo-6",
      name: "ফারিয়া নওশিন",
      name_bn: "ফারিয়া নওশিন",
      name_en: "Faria Nawshin",
      blood_group: "B-",
      department_full: "ব্যাংকিং অ্যান্ড ইন্স্যুরেন্স",
      department_short: "B&I",
      session: "2024-25",
      hall: "কবি সুফিয়া কামাল হল"
    }
  ];

  const state = {
    allLocalMembers: [],
    members: [],
    filtered: [],
    view: "card",
    page: 1,
    pageSize: 10,        // ডিফল্ট ভিউ = কার্ড
    sort: "name_asc",    // v5 ডিফল্ট সর্ট = বাংলা বর্ণমালায় নাম অনুযায়ী
    previewScope: "all", // "all" | "approved"
    search: "",
    blood: "",
    session: "",
    hall: "",
    dept: "",
    mode: "demo",
    client: null,
    lastFocusEl: null,
    duRef: null,
    searchSynonyms: [],
    deptShortMap: new Map(),
    deptCanonicalMap: new Map(),
    hallCanonicalMap: new Map()
  };

  function toBnNum(n) {
    return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }

  function formatSessionBn(s) {
    const clean = String(s || "").trim();
    return clean ? toBnNum(clean) : "উল্লেখ নেই";
  }

  function toEnDigits(s) {
    return String(s || "").replace(/[০-৯]/g, (ch) => BN_TO_EN[ch] || ch);
  }

  function normSearchText(s) {
    return toEnDigits(s)
      .replace(/[\u2212\u2013\u2014]/g, "-")
      .toLowerCase()
      .trim();
  }

  // ডিসপ্লেতে আসল মাইনাস চিহ্ন (−, U+2212); ডেটাবেস ও ফিল্টারে ASCII (-)
  function formatBloodDisplay(bg) {
    const clean = String(bg || "").trim().toUpperCase().replace(/\u2212/g, "-");
    if (!clean || clean === "N/A") return "উল্লেখ নেই";
    return clean.replace(/-/g, "\u2212");
  }

  function isLocalHost() {
    const h = String(window.location.hostname || "").toLowerCase();
    return h === "localhost" || h === "127.0.0.1" || h === "::1";
  }

  function parseSessionYear(s) {
    const en = toEnDigits(String(s || "")).trim();
    const m = en.match(/^(\d{4})/);
    return m ? Number(m[1]) : null;
  }

  function compareMembers(a, b, mode) {
    const na = getPrimaryName(a);
    const nb = getPrimaryName(b);
    if (mode === "name_asc") {
      return bnCollator.compare(na, nb);
    }
    const ya = parseSessionYear(a.session);
    const yb = parseSessionYear(b.session);
    if (ya === null && yb !== null) return 1;
    if (ya !== null && yb === null) return -1;
    if (ya !== null && yb !== null && ya !== yb) {
      return mode === "session_asc" ? ya - yb : yb - ya;
    }
    const sa = String(a.session || "").trim();
    const sb = String(b.session || "").trim();
    if (sa !== sb) {
      return mode === "session_asc" ? bnCollator.compare(sa, sb) : bnCollator.compare(sb, sa);
    }
    return bnCollator.compare(na, nb);
  }

  function normalizeBloodAscii(bg) {
    return String(bg || "").trim().toUpperCase().replace(/[\u2212\u2013\u2014]/g, "-");
  }

  function bloodKindClass(asciiBg) {
    if (!asciiBg || !BLOOD_ORDER.includes(asciiBg)) return "is-unk";
    return asciiBg.endsWith("-") ? "is-neg" : "is-pos";
  }

  function isConfigured() {
    const url = String(CFG.SUPABASE_URL || "").trim();
    const key = String(CFG.SUPABASE_ANON_KEY || "").trim();
    return Boolean(
      url &&
        key &&
        !url.includes("YOUR_SUPABASE_URL") &&
        !key.includes("YOUR_SUPABASE_ANON_KEY") &&
        /^https?:\/\//i.test(url)
    );
  }

  function getClient() {
    if (!state.client && isConfigured() && window.supabase) {
      state.client = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    }
    return state.client;
  }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg, type) {
    const wrap = document.getElementById("toastContainer");
    if (!wrap) return;
    const t = document.createElement("div");
    t.className = "toast " + (type || "info");
    t.setAttribute("role", "status");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => {
      t.style.opacity = "0";
      t.style.transition = "opacity 0.25s ease";
      setTimeout(() => t.remove(), 260);
    }, 3600);
  }

  // দৃশ্যমান UI-তে কোনো সংক্ষিপ্ত কোড নয় - শুধু পূর্ণ বাংলা নাম
  function formatDept(m) {
    return (m.department_full || "").trim() || "উল্লেখ নেই";
  }

  function deptKey(m) {
    return (m.department_full || "").trim();
  }

  function getPrimaryName(m) {
    return (m.name_bn || m.name || m.name_en || "নাম উল্লেখ নেই").trim();
  }

  function getSecondaryName(m) {
    const primary = getPrimaryName(m);
    const en = String(m.name_en || "").trim();
    if (en && en !== primary) return en;
    const orig = String(m.name || "").trim();
    if (orig && orig !== primary && /[A-Za-z]/.test(orig)) return orig;
    return "";
  }

  function applyBranding() {
    const orgName = CFG.ORG_NAME || "চন্দ্রাবতী";
    const navEl = document.getElementById("navOrgName");
    if (navEl) navEl.textContent = orgName;
    document.getElementById("orgName").textContent = orgName;
    document.getElementById("footerOrgName").textContent = orgName;
    document.getElementById("orgSubtitle").textContent = CFG.ORG_SUBTITLE || "সদস্য ও অ্যালামনাই ডিরেক্টরি";
    document.getElementById("orgTagline").textContent =
      CFG.ORG_TAGLINE || "ঢাকা বিশ্ববিদ্যালয়স্থ কিশোরগঞ্জ সদর উপজেলা হতে আগত শিক্ষার্থীদের সংগঠন";
    document.getElementById("yearSpan").textContent = toBnNum(new Date().getFullYear());
  }

  function syncThemeButton() {
    const btn = document.getElementById("themeToggleBtn");
    if (!btn) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", isDark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন");
    btn.title = isDark ? "লাইট মোড" : "ডার্ক মোড";
  }

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    if (next === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try { localStorage.setItem("chandraboti_theme", next); } catch (_) {}
    syncThemeButton();
  }

  // ডিসপ্লে-সময়ে নিরাপদ ডুপ্লিকেট মার্জ (মূল CSV/SQL/Supabase ডেটা মোছা হয় না!)
  // কেবল তখনই মার্জ হবে যখন একই (বাংলা নাম + সেশন) এবং বিভাগ/রক্ত/হল-এ কোনো পরস্পরবিরোধী তথ্য নেই।
  function mergeKeyText(s) {
    return String(s || "")
      .replace(/[\u200c\u200d]/g, "")
      .replace(/\s+/g, "")
      .toLowerCase()
      .trim();
  }

  function mergeDisplayDuplicates(list) {
    const out = [];
    const byKey = new Map();
    for (const raw of list) {
      const m = Object.assign({}, raw);
      const nk = mergeKeyText(m.name_bn || m.name);
      const sk = mergeKeyText(m.session);
      if (!nk || !sk) {
        out.push(m);
        continue;
      }
      const key = nk + "::" + sk;
      if (!byKey.has(key)) {
        byKey.set(key, [m]);
        out.push(m);
        continue;
      }
      const candidates = byKey.get(key);
      let merged = false;
      for (const ex of candidates) {
        const d1 = mergeKeyText(ex.department_full);
        const d2 = mergeKeyText(m.department_full);
        const b1 = normalizeBloodAscii(ex.blood_group);
        const b2 = normalizeBloodAscii(m.blood_group);
        const h1 = mergeKeyText(ex.hall);
        const h2 = mergeKeyText(m.hall);
        const deptOk = !d1 || !d2 || d1 === d2;
        const bloodOk = !b1 || !b2 || b1 === b2;
        const hallOk = !h1 || !h2 || h1 === h2;
        if (deptOk && bloodOk && hallOk) {
          if (!ex.department_full && m.department_full) {
            ex.department_full = m.department_full;
            ex.department_short = m.department_short || ex.department_short;
          }
          if (!ex.blood_group && m.blood_group) ex.blood_group = m.blood_group;
          if (!ex.hall && m.hall) ex.hall = m.hall;
          if (!ex.name_en && m.name_en) ex.name_en = m.name_en;
          if (m.status === "approved") ex.status = "approved";
          merged = true;
          break;
        }
      }
      if (!merged) {
        candidates.push(m);
        out.push(m);
      }
    }
    return out;
  }

  function showBanner(mode, customMsg) {
    const el = document.getElementById("demoBanner");
    const titleEl = document.getElementById("demoBannerTitle");
    const textEl = document.getElementById("demoBannerText");
    const toggleGroup = document.getElementById("previewToggleGroup");
    if (!el || !titleEl || !textEl) return;

    if (mode === "supabase") {
      el.classList.add("hidden");
      if (toggleGroup) toggleGroup.classList.add("hidden");
      return;
    }

    if (mode === "local") {
      const total = state.allLocalMembers.length;
      const mergedTotal = mergeDisplayDuplicates(state.allLocalMembers).length;
      const approved = state.allLocalMembers.filter((m) => m.status === "approved").length;
      titleEl.textContent = "লোকাল প্রিভিউ:";
      textEl.textContent =
        state.previewScope === "approved"
          ? "শুধু অনুমোদিত " + toBnNum(approved) + " জন প্রদর্শিত"
          : "ডুপ্লিকেট মার্জ করে " + toBnNum(mergedTotal) + " জন প্রদর্শিত (মোট রেকর্ড " + toBnNum(total) + ")";
      if (toggleGroup) {
        toggleGroup.classList.remove("hidden");
        const allBtn = document.getElementById("previewAllBtn");
        const appBtn = document.getElementById("previewApprovedBtn");
        if (allBtn) {
          allBtn.textContent = "সব " + toBnNum(total);
          allBtn.classList.toggle("active", state.previewScope === "all");
          allBtn.setAttribute("aria-pressed", String(state.previewScope === "all"));
        }
        if (appBtn) {
          appBtn.textContent = "শুধু অনুমোদিত " + toBnNum(approved);
          appBtn.classList.toggle("active", state.previewScope === "approved");
          appBtn.setAttribute("aria-pressed", String(state.previewScope === "approved"));
        }
      }
      el.classList.remove("hidden");
      return;
    }

    titleEl.textContent = "ডেমো প্রিভিউ:";
    textEl.textContent = customMsg || CFG.DEMO_NOTICE || "ডেমো প্রিভিউ মোড চালু আছে।";
    if (toggleGroup) toggleGroup.classList.add("hidden");
    el.classList.remove("hidden");
  }

  function setPreviewScope(scope) {
    if (state.mode !== "local") return;
    state.previewScope = scope === "approved" ? "approved" : "all";
    const subset =
      state.previewScope === "approved"
        ? state.allLocalMembers.filter((m) => m.status === "approved")
        : state.allLocalMembers.slice();
    state.members = mergeDisplayDuplicates(subset);
    showBanner("local");
    updateStatsAndFilters();
    applyFilters();
  }

  /* -------- কিশোরগঞ্জ SVG হরাইজন স্কাইলাইন স্লট -------- */
  function sanitizeSvgMarkup(rawSvg) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawSvg, "image/svg+xml");
      const svg = doc.querySelector("svg");
      if (!svg || doc.querySelector("parsererror")) return null;
      if (svg.getAttribute("data-placeholder") === "true") return null;
      svg.querySelectorAll("script, foreignObject, iframe, object, embed").forEach((n) => n.remove());
      svg.querySelectorAll("*").forEach((el) => {
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          const val = String(attr.value || "").toLowerCase();
          if (name.startsWith("on") || ((name === "href" || name === "xlink:href") && val.includes("javascript:"))) {
            el.removeAttribute(attr.name);
          }
        }
      });
      svg.setAttribute("aria-hidden", "true");
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      return svg.outerHTML;
    } catch (_) {
      return null;
    }
  }

  async function loadLandmarks() {
    const wrap = document.getElementById("landmarkSkyline");
    if (!wrap) return;
    let loadedAny = false;
    const fragments = [];
    for (const path of LANDMARK_FILES) {
      try {
        const res = await fetch(path, { cache: "no-cache" });
        if (!res.ok) continue;
        const text = await res.text();
        const safeSvg = sanitizeSvgMarkup(text);
        if (!safeSvg) continue;
        loadedAny = true;
        fragments.push('<div class="landmark-item">' + safeSvg + "</div>");
      } catch (_) {
        // ফাইল না থাকলে চুপচাপ এড়িয়ে যাবে
      }
    }
    if (loadedAny) {
      wrap.innerHTML = fragments.join("");
      wrap.classList.remove("is-empty");
    } else {
      wrap.innerHTML = "";
      wrap.classList.add("is-empty");
    }
  }

  /* -------- ঢাবি অফিসিয়াল রেফারেন্স (datalist + সার্চ সিনোনিম + auto-short) -------- */
  async function loadDuReference() {
    try {
      const res = await fetch("data/du_reference.json", { cache: "no-cache" });
      if (!res.ok) return;
      const ref = await res.json();
      state.duRef = ref;

      const hallMap = new Map();
      const hallDl = document.getElementById("hallOptions");
      if (Array.isArray(ref.halls)) {
        if (hallDl) {
          hallDl.innerHTML = ref.halls
            .map((h) => '<option value="' + esc(h.bn) + '"></option>')
            .join("");
        }
        for (const h of ref.halls) {
          if (!h.bn) continue;
          const keys = [h.bn, h.en].concat(h.short || [], h.aliases || []).filter(Boolean);
          for (const k of keys) hallMap.set(normSearchText(k).replace(/[\u200c\u200d]/g, ""), h.bn);
        }
      }
      state.hallCanonicalMap = hallMap;

      const deptItems = [].concat(ref.departments || [], ref.institutes || []);
      const deptDl = document.getElementById("deptOptions");
      if (deptDl) {
        deptDl.innerHTML = deptItems
          .map((d) => '<option value="' + esc(d.bn) + '"></option>')
          .join("");
      }

      const shortMap = new Map();
      const deptCanonMap = new Map();
      for (const d of deptItems) {
        const primaryShort = Array.isArray(d.short) && d.short.length ? d.short[0] : "";
        const keys = [d.bn, d.en].concat(d.short || [], d.aliases || []).filter(Boolean);
        for (const k of keys) {
          const nk = normSearchText(k).replace(/[\u200c\u200d]/g, "");
          if (primaryShort) shortMap.set(nk, primaryShort);
          if (d.bn) deptCanonMap.set(nk, d.bn);
        }
      }
      state.deptShortMap = shortMap;
      state.deptCanonicalMap = deptCanonMap;

      const groups = [];
      const allItems = [].concat(ref.halls || [], deptItems);
      for (const item of allItems) {
        const rawTokens = [item.bn, item.en]
          .concat(item.short || [], item.aliases || [])
          .filter(Boolean)
          .map(normSearchText);
        if (!rawTokens.length) continue;
        groups.push({
          tokens: Array.from(new Set(rawTokens)),
          expanded: rawTokens.join(" ")
        });
      }
      state.searchSynonyms = groups;
    } catch (_) {
      // রেফারেন্স লোড না হলেও মূল ডিরেক্টরি স্বাভাবিকভাবে চলবে
    }
  }

  function buildMemberSearchHaystack(m) {
    const baseParts = [
      m.name,
      m.name_bn,
      m.name_en,
      m.blood_group,
      formatBloodDisplay(m.blood_group),
      m.department_full,
      m.department_short,
      m.session,
      m.hall
    ];
    let hay = normSearchText(baseParts.join(" "));
    if (!state.searchSynonyms.length) return hay;

    const fieldVals = [m.department_full, m.department_short, m.hall]
      .filter(Boolean)
      .map(normSearchText);

    const extras = [];
    for (const grp of state.searchSynonyms) {
      let matched = false;
      for (const fv of fieldVals) {
        if (!fv) continue;
        if (grp.tokens.some((tok) => tok === fv || (tok.length >= 4 && fv.includes(tok)))) {
          matched = true;
          break;
        }
      }
      if (matched) extras.push(grp.expanded);
    }
    if (extras.length) hay += " " + extras.join(" ");
    return hay;
  }

  /* -------- পরিসংখ্যান, সাইডবার ৪×২ রক্তের গ্রিড ও চার্ট -------- */
  function populateSelect(id, placeholder, values, desc, formatLabelFn) {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value;
    const unique = Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
      desc ? bnCollator.compare(b, a) : bnCollator.compare(a, b)
    );
    el.innerHTML =
      '<option value="">' +
      esc(placeholder) +
      "</option>" +
      unique
        .map((v) => '<option value="' + esc(v) + '">' + esc(formatLabelFn ? formatLabelFn(v) : v) + "</option>")
        .join("");
    if (unique.includes(prev)) el.value = prev;
  }

  function getBloodCounts() {
    const counts = {};
    for (const bg of BLOOD_ORDER) counts[bg] = 0;
    for (const m of state.members) {
      const k = normalizeBloodAscii(m.blood_group);
      if (Object.prototype.hasOwnProperty.call(counts, k)) counts[k] += 1;
    }
    return counts;
  }

  function renderBloodGrid4x2() {
    const grid = document.getElementById("bloodGrid4x2");
    const allBtn = document.getElementById("bloodAllBtn");
    if (allBtn) {
      const isAll = state.blood === "";
      allBtn.classList.toggle("active", isAll);
      allBtn.setAttribute("aria-pressed", String(isAll));
    }
    if (!grid) return;
    const counts = getBloodCounts();
    grid.innerHTML = BLOOD_ORDER.map((bg) => {
      const disp = formatBloodDisplay(bg);
      const cnt = counts[bg] || 0;
      const isNeg = bg.endsWith("-");
      const isActive = state.blood === bg;
      return (
        '<button type="button" class="blood-mini-btn ' +
        (isNeg ? "is-neg" : "is-pos") +
        (isActive ? " active" : "") +
        '" data-blood="' +
        esc(bg) +
        '" aria-pressed="' +
        String(isActive) +
        '" title="' +
        esc(disp + " · " + toBnNum(cnt) + " জন · দিতে পারে: " + BLOOD_COMPAT[bg].tip) +
        '">' +
        "<span>" + esc(disp) + "</span>" +
        '<span class="mini-cnt">' + toBnNum(cnt) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderBloodChartTable() {
    const tbody = document.getElementById("bloodChartBody");
    if (!tbody) return;
    const counts = getBloodCounts();
    tbody.innerHTML = BLOOD_ORDER.map((bg) => {
      const disp = formatBloodDisplay(bg);
      const kind = bg.endsWith("-") ? "is-neg" : "is-pos";
      const cnt = counts[bg] || 0;
      return (
        "<tr>" +
        '<td><span class="blood-tag ' + kind + '">' + esc(disp) + "</span></td>" +
        "<td>" + esc(BLOOD_COMPAT[bg].donate) + "</td>" +
        "<td>" + esc(BLOOD_COMPAT[bg].receive) + "</td>" +
        '<td class="tabular"><strong>' + toBnNum(cnt) + " জন</strong></td>" +
        "</tr>"
      );
    }).join("");
  }

  function updateMobileFilterBadge() {
    const labelEl = document.getElementById("mobileFilterLabel");
    if (!labelEl) return;
    const count = [state.blood, state.session, state.hall, state.dept].filter(Boolean).length;
    labelEl.textContent = count > 0 ? "ফিল্টার (" + toBnNum(count) + ")" : "ফিল্টার";
  }

  function updateStatsAndFilters() {
    const list = state.members;
    const sessions = new Set(list.map((m) => (m.session || "").trim()).filter(Boolean));
    const halls = new Set(list.map((m) => (m.hall || "").trim()).filter(Boolean));
    const depts = new Set(list.map(deptKey).filter(Boolean));
    const negCount = list.filter((m) => {
      const bg = normalizeBloodAscii(m.blood_group);
      return BLOOD_ORDER.includes(bg) && bg.endsWith("-");
    }).length;

    document.getElementById("statTotal").textContent = toBnNum(list.length);
    document.getElementById("statNegCount").textContent = toBnNum(negCount);
    document.getElementById("statSessions").textContent = toBnNum(sessions.size);
    document.getElementById("statHalls").textContent = toBnNum(halls.size);
    document.getElementById("statDepts").textContent = toBnNum(depts.size);

    populateSelect("sessionFilter", "সব সেশন", list.map((m) => (m.session || "").trim()), true, formatSessionBn);
    populateSelect("hallFilter", "সব হল", list.map((m) => (m.hall || "").trim()), false);
    populateSelect("deptFilter", "সব ডিপার্টমেন্ট", list.map(deptKey), false);
    renderBloodGrid4x2();
    renderBloodChartTable();
  }

  function setBloodFilter(asciiVal) {
    state.blood = normalizeBloodAscii(asciiVal);
    const sel = document.getElementById("bloodFilter");
    if (sel) sel.value = state.blood;
    renderBloodGrid4x2();
    applyFilters();
  }

  function applyFilters() {
    const q = normSearchText(state.search);
    state.filtered = state.members.filter((m) => {
      if (state.blood && normalizeBloodAscii(m.blood_group) !== state.blood) return false;
      if (state.session && (m.session || "").trim() !== state.session) return false;
      if (state.hall && (m.hall || "").trim() !== state.hall) return false;
      if (state.dept && deptKey(m) !== state.dept) return false;
      if (q) {
        if (!buildMemberSearchHaystack(m).includes(q)) return false;
      }
      return true;
    });

    // সর্ট প্রয়োগ (ডিফল্ট: সর্বশেষ সেশন আগে, একই সেশনে বাংলা নামের ক্রম)
    state.filtered.sort((a, b) => compareMembers(a, b, state.sort));

    state.page = 1;
    updateMobileFilterBadge();
    const bloodLabel = state.blood ? " · গ্রুপ " + formatBloodDisplay(state.blood) : "";
    document.getElementById("resultsCount").innerHTML =
      "দেখানো হচ্ছে <strong>" +
      toBnNum(state.filtered.length) +
      "</strong> জন (মোট " +
      toBnNum(state.members.length) +
      " জন)" +
      esc(bloodLabel);

    renderDirectory();
  }

  function renderBloodSticker(rawBg) {
    const ascii = normalizeBloodAscii(rawBg);
    const disp = formatBloodDisplay(ascii);
    const kind = bloodKindClass(ascii);
    const compat = BLOOD_COMPAT[ascii];
    const tipText = compat ? "দিতে পারে: " + compat.tip : "";
    const tipAttr = tipText ? ' data-tooltip="' + esc(tipText) + '"' : "";
    return (
      '<span class="blood-sticker ' +
      kind +
      '" tabindex="0" aria-label="রক্তের গ্রুপ ' +
      esc(disp) +
      (compat ? ", দিতে পারে: " + esc(compat.tip) : "") +
      '"' +
      tipAttr +
      ">" +
      (kind === "is-unk" ? "" : ICONS.droplet) +
      esc(disp) +
      "</span>"
    );
  }

  function renderBloodTag(rawBg) {
    const ascii = normalizeBloodAscii(rawBg);
    const disp = formatBloodDisplay(ascii);
    const kind = bloodKindClass(ascii);
    return (
      '<span class="blood-tag ' + kind + '" aria-label="রক্তের গ্রুপ ' + esc(disp) + '">' + esc(disp) + "</span>"
    );
  }

  function renderSingleCard(m) {
    const primaryName = getPrimaryName(m);
    const subName = getSecondaryName(m);
    return (
      '<article class="member-card">' +
      renderBloodSticker(m.blood_group) +
      '<div class="card-head">' +
      '<h3 class="member-name">' + esc(primaryName) + "</h3>" +
      (subName ? '<span class="name-en-sub">' + esc(subName) + "</span>" : "") +
      "</div>" +
      '<div class="card-body">' +
      '<div class="meta-box meta-box--dept">' +
      '<div class="meta-box-head"><span class="meta-icon-wrap">' + ICONS.gradCap + "</span><span>বিভাগ</span></div>" +
      '<div class="meta-box-value">' + esc(formatDept(m)) + "</div>" +
      "</div>" +
      '<div class="meta-row-bottom">' +
      '<div class="meta-box meta-box--session">' +
      '<div class="meta-box-head"><span class="meta-icon-wrap">' + ICONS.calendar + "</span><span>সেশন</span></div>" +
      '<div class="meta-box-value session-num">' + esc(formatSessionBn(m.session)) + "</div>" +
      "</div>" +
      '<div class="meta-box meta-box--hall">' +
      '<div class="meta-box-head"><span class="meta-icon-wrap">' + ICONS.building + "</span><span>হল</span></div>" +
      '<div class="meta-box-value">' + esc(m.hall || "উল্লেখ নেই") + "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  // কার্ডের ভেতরে কোলনবিহীন .card-head + .card-body + সমান উচ্চতার .meta-box গ্রিড
  // সেশন অনুযায়ী সর্ট থাকলে প্রতিটি সেশনের শুরুতে পরিষ্কার সেশন হেডার বার
  function renderCards(list) {
    if (state.sort === "name_asc") {
      return '<div class="cards-grid">' + list.map(renderSingleCard).join("") + "</div>";
    }
    const groups = [];
    const groupMap = new Map();
    for (const m of list) {
      const rawSess = String(m.session || "").trim();
      const key = rawSess || "__NONE__";
      if (!groupMap.has(key)) {
        const g = {
          key: key,
          label: rawSess ? "সেশন " + formatSessionBn(rawSess) : "সেশন উল্লেখ নেই",
          items: []
        };
        groupMap.set(key, g);
        groups.push(g);
      }
      groupMap.get(key).items.push(m);
    }
    return groups
      .map(
        (g) =>
          '<section class="session-group" aria-label="' +
          esc(g.label) +
          '">' +
          '<div class="session-group-head">' +
          '<h2 class="session-group-title">' + esc(g.label) + "</h2>" +
          "</div>" +
          '<div class="cards-grid">' + g.items.map(renderSingleCard).join("") + "</div>" +
          "</section>"
      )
      .join("");
  }

  function renderTable(list) {
    const rows = list
      .map((m) => {
        const primaryName = getPrimaryName(m);
        const subName = getSecondaryName(m);
        return (
          "<tr>" +
          '<td><span class="table-member-name">' + esc(primaryName) + "</span>" + (subName ? '<span class="name-en-sub">' + esc(subName) + "</span>" : "") + "</td>" +
          "<td>" + renderBloodTag(m.blood_group) + "</td>" +
          "<td>" + esc(formatDept(m)) + "</td>" +
          '<td><span class="session-value">' + esc(formatSessionBn(m.session)) + "</span></td>" +
          "<td>" + (m.hall ? esc(m.hall) : '<span class="na">উল্লেখ নেই</span>') + "</td>" +
          "</tr>"
        );
      })
      .join("");

    return (
      '<div class="table-wrap"><table class="dir-table">' +
      "<thead><tr>" +
      "<th>নাম</th><th>রক্তের গ্রুপ</th><th>ডিপার্টমেন্ট</th><th>সেশন</th><th>হল</th>" +
      "</tr></thead>" +
      "<tbody>" + rows + "</tbody>" +
      "</table></div>"
    );
  }

  function renderDirectory() {
    const mount = document.getElementById("directoryMount");
    mount.setAttribute("aria-busy", "false");
    if (!state.filtered.length) {
      mount.innerHTML =
        '<div class="state-box">' +
        "<h3>কোনো মিল পাওয়া যায়নি</h3>" +
        "<p>আপনার সার্চ বা ফিল্টারের সাথে মিলছে এমন কোনো সদস্য পাওয়া যায়নি।</p>" +
        '<button type="button" class="btn btn-outline" id="emptyResetBtn">সব ফিল্টার রিসেট করুন</button>' +
        "</div>";
      window.renderPager(mount, 0, state, renderDirectory);
      const btn = document.getElementById("emptyResetBtn");
      if (btn) btn.addEventListener("click", resetFilters);
      return;
    }
    const pageItems = window.pageSlice(state.filtered, state);
    mount.innerHTML = state.view === "table" ? renderTable(pageItems) : renderCards(pageItems);
    window.renderPager(mount, state.filtered.length, state, renderDirectory);
  }

  function resetFilters() {
    state.search = "";
    state.blood = "";
    state.session = "";
    state.hall = "";
    state.dept = "";
    document.getElementById("searchInput").value = "";
    document.getElementById("clearSearchBtn").classList.add("hidden");
    const kbd = document.getElementById("searchKbd");
    if (kbd) kbd.classList.remove("hidden");
    document.getElementById("bloodFilter").value = "";
    document.getElementById("sessionFilter").value = "";
    document.getElementById("hallFilter").value = "";
    document.getElementById("deptFilter").value = "";
    renderBloodGrid4x2();
    applyFilters();
  }

  function setView(mode) {
    state.view = mode === "table" ? "table" : "card";
    const cardBtn = document.getElementById("viewCardBtn");
    const tableBtn = document.getElementById("viewTableBtn");
    cardBtn.classList.toggle("active", state.view === "card");
    cardBtn.setAttribute("aria-pressed", String(state.view === "card"));
    tableBtn.classList.toggle("active", state.view === "table");
    tableBtn.setAttribute("aria-pressed", String(state.view === "table"));
    renderDirectory();
  }

  /* -------- মডাল ও ফর্ম নরমালাইজেশন -------- */
  function openModal(id, focusId) {
    const modal = document.getElementById(id);
    if (!modal) return;
    state.lastFocusEl = document.activeElement;
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (focusId) {
      setTimeout(() => {
        const el = document.getElementById(focusId);
        if (el) el.focus();
      }, 40);
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("hidden");
    document.body.style.overflow = "";
    if (state.lastFocusEl && typeof state.lastFocusEl.focus === "function") {
      state.lastFocusEl.focus();
    }
  }

  function openSubmitModal(defaultType) {
    document.getElementById("submitError").classList.add("hidden");
    if (defaultType) document.getElementById("reqType").value = defaultType;
    openModal("submitModal", "fNameBn");
  }

  function normalizeSubmissionPhone(raw) {
    const s = toEnDigits(raw).trim();
    if (!s) return "";
    const digits = s.replace(/\D/g, "");
    if (digits.startsWith("880") && digits.length === 13) return digits.slice(2);
    if (digits.length === 10 && /^1[3-9]\d{8}$/.test(digits)) return "0" + digits;
    if (/^01[3-9]\d{8}$/.test(digits)) return digits;
    return s;
  }

  function normalizeSession(raw) {
    const cleaned = toEnDigits(raw)
      .replace(/[\u2212\u2013\u2014]/g, "-")
      .replace(/\s*-\s*/g, "-")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return "";
    let m = cleaned.match(/^(\d{4})-(\d{4})$/);
    if (m) {
      const y1 = Number(m[1]);
      const y2 = Number(m[2]);
      if (y2 === y1 + 1) return y1 + "-" + String(y2).slice(2);
    }
    m = cleaned.match(/^(\d{2})-(\d{2})$/);
    if (m) {
      const y1 = Number(m[1]);
      const y2 = Number(m[2]);
      if ((y1 + 1) % 100 === y2 && y1 <= 40) {
        return "20" + String(y1).padStart(2, "0") + "-" + String(y2).padStart(2, "0");
      }
    }
    m = cleaned.match(/^(\d{4})-(\d{2})$/);
    if (m) return m[1] + "-" + m[2];
    return cleaned;
  }

  function autoNormalizeHall() {
    const hallEl = document.getElementById("fHall");
    if (!hallEl || !state.hallCanonicalMap.size) return;
    const key = normSearchText(hallEl.value).replace(/[\u200c\u200d]/g, "").replace(/[.,;:]+$/, "");
    if (state.hallCanonicalMap.has(key)) {
      hallEl.value = state.hallCanonicalMap.get(key);
    }
  }

  function autoNormalizeDept() {
    const fullEl = document.getElementById("fDeptFull");
    if (!fullEl || !state.deptCanonicalMap.size) return "";
    const key = normSearchText(fullEl.value).replace(/[\u200c\u200d]/g, "").replace(/[.,;:]+$/, "");
    if (state.deptCanonicalMap.has(key)) {
      fullEl.value = state.deptCanonicalMap.get(key);
    }
    return state.deptShortMap.get(key) || "";
  }

  async function handleSubmitForm(e) {
    e.preventDefault();
    const errBox = document.getElementById("submitError");
    errBox.classList.add("hidden");
    errBox.textContent = "";

    const reqType = document.getElementById("reqType").value;
    const nameBn = document.getElementById("fNameBn").value.trim();
    const nameEn = document.getElementById("fNameEn").value.trim();
    const name = nameBn || nameEn;
    const blood = normalizeBloodAscii(document.getElementById("fBlood").value);
    const session = normalizeSession(document.getElementById("fSession").value);
    document.getElementById("fSession").value = session;
    const deptShort = autoNormalizeDept();
    autoNormalizeHall();
    const deptFull = document.getElementById("fDeptFull").value.trim();
    const hall = document.getElementById("fHall").value.trim();
    const phone = normalizeSubmissionPhone(document.getElementById("fPhone").value);
    const rawNote = document.getElementById("fNotes").value.trim();

    if (name.length < 2) {
      errBox.textContent = "অনুগ্রহ করে কমপক্ষে ২ অক্ষরের বাংলা অথবা ইংরেজি নাম লিখুন।";
      errBox.classList.remove("hidden");
      document.getElementById("fNameBn").focus();
      return;
    }

    if (phone && !/^01[3-9]\d{8}$/.test(phone)) {
      errBox.textContent = "মোবাইল নম্বরটি সঠিক বাংলাদেশি ফরম্যাটে (01XXXXXXXXX) দিন অথবা খালি রাখুন।";
      errBox.classList.remove("hidden");
      document.getElementById("fPhone").focus();
      return;
    }

    const payload = {
      name: name,
      name_bn: nameBn,
      name_en: nameEn,
      blood_group: blood,
      department_full: deptFull,
      department_short: deptShort,
      session: session,
      hall: hall,
      phone: phone,
      status: "pending",
      needs_review: false,
      notes: ("[" + reqType + "] " + rawNote).trim().slice(0, 1000)
    };

    const btn = document.getElementById("submitSaveBtn");
    btn.disabled = true;
    btn.textContent = "জমা হচ্ছে...";

    try {
      const client = getClient();
      if (!client || state.mode !== "supabase") {
        showToast("লোকাল/ডেমো প্রিভিউ: Supabase যুক্ত না থাকায় তথ্যটি সার্ভারে সংরক্ষণ হয়নি। config.js সেটআপ করুন।", "warn");
        closeModal("submitModal");
        document.getElementById("submitForm").reset();
        return;
      }

      // গুরুত্বপূর্ণ: anon রোলে SELECT নেই, তাই .select() কল করা যাবে না!
      const { error } = await client.from("members").insert([payload]);
      if (error) throw error;

      document.getElementById("submitForm").reset();
      closeModal("submitModal");
      showToast("ধন্যবাদ! আপনার তথ্যটি যাচাইয়ের জন্য সফলভাবে জমা হয়েছে (Pending)।", "success");
    } catch (err) {
      errBox.textContent = "তথ্য জমা দেওয়া যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।";
      errBox.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "অনুরোধ জমা দিন";
    }
  }

  function bindControls() {
    const searchInput = document.getElementById("searchInput");
    const clearBtn = document.getElementById("clearSearchBtn");
    const searchKbd = document.getElementById("searchKbd");
    searchInput.addEventListener("input", () => {
      state.search = searchInput.value;
      clearBtn.classList.toggle("hidden", !state.search);
      if (searchKbd) searchKbd.classList.toggle("hidden", Boolean(state.search));
      applyFilters();
    });
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      state.search = "";
      clearBtn.classList.add("hidden");
      if (searchKbd) searchKbd.classList.remove("hidden");
      searchInput.focus();
      applyFilters();
    });

    // মোবাইলে কোলাপসিবল ফিল্টার টগল
    const mobileToggle = document.getElementById("mobileFilterToggle");
    const filterCollapse = document.getElementById("filterCollapse");
    mobileToggle.addEventListener("click", () => {
      const open = filterCollapse.classList.toggle("is-open");
      mobileToggle.setAttribute("aria-expanded", String(open));
    });

    // সাইডবার ৪×২ রক্তের গ্রুপ বাটন গ্রিড ও "সব" বাটন
    document.getElementById("bloodGrid4x2").addEventListener("click", (e) => {
      const btn = e.target.closest(".blood-mini-btn");
      if (!btn) return;
      const val = btn.getAttribute("data-blood") || "";
      setBloodFilter(state.blood === val ? "" : val);
    });
    document.getElementById("bloodAllBtn").addEventListener("click", () => setBloodFilter(""));

    // সিঙ্কড সেকেন্ডারি সিলেক্ট ও ড্রপডাউন ফিল্টার
    document.getElementById("bloodFilter").addEventListener("change", (e) => setBloodFilter(e.target.value));
    document.getElementById("sessionFilter").addEventListener("change", (e) => {
      state.session = e.target.value;
      applyFilters();
    });
    document.getElementById("hallFilter").addEventListener("change", (e) => {
      state.hall = e.target.value;
      applyFilters();
    });
    document.getElementById("deptFilter").addEventListener("change", (e) => {
      state.dept = e.target.value;
      applyFilters();
    });
    document.getElementById("resetFiltersBtn").addEventListener("click", resetFilters);
    document.getElementById("sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value || "session_desc";
      applyFilters();
    });
    document.getElementById("previewAllBtn").addEventListener("click", () => setPreviewScope("all"));
    document.getElementById("previewApprovedBtn").addEventListener("click", () => setPreviewScope("approved"));
    document.getElementById("viewCardBtn").addEventListener("click", () => setView("card"));
    document.getElementById("viewTableBtn").addEventListener("click", () => setView("table"));
    const printBtn = document.getElementById("printBtn");
    if (printBtn) printBtn.addEventListener("click", () => window.print());

    // ফর্মে শর্টকোড অটো-ফিল ও সেশন নরমালাইজেশন
    document.getElementById("fDeptFull").addEventListener("blur", autoNormalizeDept);
    document.getElementById("fDeptFull").addEventListener("change", autoNormalizeDept);
    document.getElementById("fHall").addEventListener("blur", autoNormalizeHall);
    document.getElementById("fHall").addEventListener("change", autoNormalizeHall);
    document.getElementById("fSession").addEventListener("blur", (e) => {
      e.target.value = normalizeSession(e.target.value);
    });
    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

    // ব্লাড ম্যাচিং চার্ট মডাল
    document.getElementById("openChartBtn").addEventListener("click", () => {
      renderBloodChartTable();
      openModal("bloodChartModal", "closeChartBtn");
    });
    document.getElementById("closeChartBtn").addEventListener("click", () => closeModal("bloodChartModal"));
    document.getElementById("doneChartBtn").addEventListener("click", () => closeModal("bloodChartModal"));
    document.getElementById("bloodChartModal").addEventListener("click", (e) => {
      if (e.target.id === "bloodChartModal") closeModal("bloodChartModal");
    });

    // সাবমিশন মডাল
    document.getElementById("openSubmitBtn").addEventListener("click", () => openSubmitModal("নতুন সদস্য"));
    document.getElementById("footerSubmitBtn").addEventListener("click", () => openSubmitModal("তথ্য সংশোধন"));
    document.getElementById("closeSubmitBtn").addEventListener("click", () => closeModal("submitModal"));
    document.getElementById("cancelSubmitBtn").addEventListener("click", () => closeModal("submitModal"));
    document.getElementById("submitModal").addEventListener("click", (e) => {
      if (e.target.id === "submitModal") closeModal("submitModal");
    });
    document.getElementById("submitForm").addEventListener("submit", handleSubmitForm);

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key || "").toLowerCase() === "p") {
        e.preventDefault();
        showToast("প্রিন্ট সুবিধাটি শুধুমাত্র অ্যাডমিন প্যানেলে সংরক্ষিত।", "warn");
        return;
      }
      if (e.key === "Escape") {
        if (!document.getElementById("submitModal").classList.contains("hidden")) closeModal("submitModal");
        if (!document.getElementById("bloodChartModal").classList.contains("hidden")) closeModal("bloodChartModal");
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
        const isEditable = tag === "input" || tag === "textarea" || tag === "select" || (document.activeElement && document.activeElement.isContentEditable);
        const modalOpen = !document.getElementById("submitModal").classList.contains("hidden") || !document.getElementById("bloodChartModal").classList.contains("hidden");
        if (!isEditable && !modalOpen) {
          e.preventDefault();
          requestAnimationFrame(() => {
            searchInput.focus();
            searchInput.select();
          });
        }
      }
    });
  }

  async function loadMembers() {
    // (ক) Supabase কনফিগার করা থাকলে -> শুধু public_members ভিউ
    const client = getClient();
    if (client) {
      const { data, error } = await client
        .from("public_members")
        .select("id, name, name_bn, name_en, blood_group, department_full, department_short, session, hall")
        .order("session", { ascending: false })
        .order("name", { ascending: true });
      if (error) throw error;
      state.mode = "supabase";
      showBanner("supabase");
      return data || [];
    }

    // (খ) localhost / 127.0.0.1-এ চললে -> /__local_members.json (ফোন-বিহীন লোকাল প্রিভিউ)
    if (isLocalHost()) {
      try {
        const res = await fetch("/__local_members.json", { cache: "no-store" });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length) {
            state.mode = "local";
            state.allLocalMembers = list;
            state.previewScope = "all";
            showBanner("local");
            return mergeDisplayDuplicates(list.slice());
          }
        }
      } catch (_) {
        // ফাইল না থাকলে নিচে নিরাপদ ডেমো ফলব্যাকে যাবে
      }
    }

    // (গ) অন্য যেকোনো হোস্টে (যেমন GitHub Pages) -> নিরাপদ কাল্পনিক ডেমো ফলব্যাক
    state.mode = "demo";
    showBanner("demo");
    return DEMO_MEMBERS;
  }

  async function init() {
    applyBranding();
    syncThemeButton();
    bindControls();
    const [membersResult] = await Promise.all([
      loadMembers().catch((err) => {
        if (CFG.DEMO_FALLBACK) {
          state.mode = "demo";
          showBanner("demo", "Supabase-এ সংযোগ পাওয়া যায়নি; আপাতত কাল্পনিক ডেমো ডেটা দেখানো হচ্ছে।");
          return DEMO_MEMBERS;
        }
        return err;
      }),
      loadDuReference(),
      loadLandmarks()
    ]);

    if (membersResult instanceof Error) {
      const mount = document.getElementById("directoryMount");
      mount.setAttribute("aria-busy", "false");
      mount.innerHTML =
        '<div class="state-box"><h3>তথ্য লোড করা যায়নি</h3><p>দয়া করে কিছুক্ষণ পর আবার চেষ্টা করুন।</p></div>';
      return;
    }

    state.members = membersResult || [];
    updateStatsAndFilters();
    applyFilters();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
