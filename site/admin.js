// =====================================================================
// চন্দ্রাবতী সুরক্ষিত অ্যাডমিন প্যানেল
// নিরাপত্তা:
//   - কোনো হার্ডকোডেড পাসওয়ার্ড নেই।
//   - শুধুমাত্র Supabase Auth + public.admin_users যাচাই।
//   - কোনো service_role key ব্যবহৃত হয় না।
// =====================================================================

(function () {
  "use strict";

  const CFG = window.APP_CONFIG || {};
  const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  const BN_TO_EN = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

  const state = {
    page: 1,
    pageSize: 10,
    sizes: [10, 20, 50, 100],
    client: null,
    user: null,
    members: [],
    filtered: [],
    deleteId: null,
    lastFocus: null,
    deptCanonMap: new Map(),
    deptShortMap: new Map(),
    hallCanonMap: new Map()
  };

  function normRefKey(s) {
    return toEnDigits(s).replace(/[\u200c\u200d]/g, "").toLowerCase().trim().replace(/[.,;:]+$/, "");
  }

  function syncThemeButton() {
    const btn = document.getElementById("themeToggleBtn");
    if (!btn) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", isDark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন");
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    if (next === "dark") document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    try { localStorage.setItem("chandraboti_theme", next); } catch (_) {}
    syncThemeButton();
  }

  async function loadDuReferenceForAdmin() {
    try {
      const res = await fetch("data/du_reference.json", { cache: "no-cache" });
      if (!res.ok) return;
      const ref = await res.json();
      const hallDl = document.getElementById("hallOptions");
      if (Array.isArray(ref.halls)) {
        if (hallDl) hallDl.innerHTML = ref.halls.map((h) => '<option value="' + esc(h.bn) + '"></option>').join("");
        for (const h of ref.halls) {
          for (const k of [h.bn, h.en].concat(h.short || [], h.aliases || []).filter(Boolean)) {
            state.hallCanonMap.set(normRefKey(k), h.bn);
          }
        }
      }
      const depts = [].concat(ref.departments || [], ref.institutes || []);
      const deptDl = document.getElementById("deptOptions");
      if (deptDl) deptDl.innerHTML = depts.map((d) => '<option value="' + esc(d.bn) + '"></option>').join("");
      for (const d of depts) {
        const primaryShort = Array.isArray(d.short) && d.short.length ? d.short[0] : "";
        for (const k of [d.bn, d.en].concat(d.short || [], d.aliases || []).filter(Boolean)) {
          const nk = normRefKey(k);
          if (d.bn) state.deptCanonMap.set(nk, d.bn);
          if (primaryShort) state.deptShortMap.set(nk, primaryShort);
        }
      }
    } catch (_) {}
  }

  function autoNormalizeAdminDept() {
    const fullEl = document.getElementById("mDeptFull");
    const shortEl = document.getElementById("mDeptShort");
    if (!fullEl) return;
    const nk = normRefKey(fullEl.value);
    if (state.deptCanonMap.has(nk)) fullEl.value = state.deptCanonMap.get(nk);
    if (shortEl && !shortEl.value.trim() && state.deptShortMap.has(nk)) {
      shortEl.value = state.deptShortMap.get(nk);
    }
  }

  function autoNormalizeAdminHall() {
    const hallEl = document.getElementById("mHall");
    if (!hallEl) return;
    const nk = normRefKey(hallEl.value);
    if (state.hallCanonMap.has(nk)) hallEl.value = state.hallCanonMap.get(nk);
  }

  function toBnNum(n) {
    return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }

  function toEnDigits(s) {
    return String(s || "").replace(/[০-৯]/g, (ch) => BN_TO_EN[ch] || ch);
  }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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

  function normalizeValidBdPhone(raw) {
    const digits = toEnDigits(raw).replace(/\D/g, "");
    if (digits.startsWith("880") && digits.length === 13 && /^8801[3-9]\d{8}$/.test(digits)) {
      return digits.slice(2);
    }
    if (digits.length === 10 && /^1[3-9]\d{8}$/.test(digits)) {
      return "0" + digits;
    }
    if (/^01[3-9]\d{8}$/.test(digits)) {
      return digits;
    }
    return "";
  }

  function copyText(text, successMsg) {
    if (!text) {
      showToast("কপি করার মতো কোনো বৈধ ফোন নাম্বার নেই।", "warn");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMsg || "ক্লিপবোর্ডে কপি হয়েছে!", "success"))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg || "ক্লিপবোর্ডে কপি হয়েছে!", "success");
    } catch (_) {
      showToast("কপি করা যায়নি - ম্যানুয়ালি কপি করুন।", "error");
    }
    ta.remove();
  }

  function deptDisplay(m) {
    if (m.department_full && m.department_short) {
      return m.department_full + " (" + m.department_short + ")";
    }
    return m.department_full || m.department_short || "-";
  }

  function deptFilterKey(m) {
    return (m.department_full || m.department_short || "").trim();
  }

  function statusLabel(st) {
    if (st === "approved") return "Approved";
    if (st === "rejected") return "Rejected";
    return "Pending";
  }

  /* -------- অথেনটিকেশন ও admin_users যাচাই -------- */
  async function verifyAdminAndEnter(session) {
    const client = getClient();
    const loginErr = document.getElementById("loginError");
    loginErr.classList.add("hidden");

    if (!session || !session.user) {
      showLoginView();
      return;
    }

    const { data, error } = await client
      .from("admin_users")
      .select("user_id, email")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (error || !data) {
      await client.auth.signOut();
      showLoginView();
      loginErr.textContent = "এই অ্যাকাউন্টটি admin_users তালিকায় অনুমোদিত অ্যাডমিন নয়।";
      loginErr.classList.remove("hidden");
      return;
    }

    state.user = session.user;
    document.getElementById("adminUserEmail").textContent = session.user.email || "অ্যাডমিন";
    document.getElementById("adminUserEmail").classList.remove("hidden");
    document.getElementById("logoutBtn").classList.remove("hidden");
    document.getElementById("loginSection").classList.add("hidden");
    document.getElementById("dashboardSection").classList.remove("hidden");
    await loadAllMembers();
    await loadAdmins();
  }

  function showLoginView() {
    state.user = null;
    state.members = [];
    state.filtered = [];
    document.getElementById("adminUserEmail").classList.add("hidden");
    document.getElementById("logoutBtn").classList.add("hidden");
    document.getElementById("dashboardSection").classList.add("hidden");
    document.getElementById("loginSection").classList.remove("hidden");
  }

  async function handleLogin(e) {
    e.preventDefault();
    const errBox = document.getElementById("loginError");
    errBox.classList.add("hidden");
    const client = getClient();
    if (!client) {
      errBox.textContent = "আগে site/config.js-এ Supabase URL ও Anon Key সেটআপ করুন।";
      errBox.classList.remove("hidden");
      return;
    }

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    if (!email || !password) {
      errBox.textContent = "ইমেইল এবং পাসওয়ার্ড উভয়ই দিন।";
      errBox.classList.remove("hidden");
      return;
    }

    const btn = document.getElementById("loginSubmitBtn");
    btn.disabled = true;
    btn.textContent = "যাচাই হচ্ছে...";
    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      document.getElementById("loginPassword").value = "";
      await verifyAdminAndEnter(data.session);
    } catch (err) {
      errBox.textContent = "লগইন ব্যর্থ হয়েছে। ইমেইল বা পাসওয়ার্ড সঠিক কিনা যাচাই করুন।";
      errBox.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "লগইন করুন";
    }
  }

  async function handleLogout() {
    const client = getClient();
    if (client) await client.auth.signOut();
    showLoginView();
    showToast("সফলভাবে লগআউট হয়েছে।", "info");
  }

  /* -------- ডেটা লোড (১০০০-রো পেজিনেশন নিরাপদ) -------- */
  async function loadAllMembers() {
    const mount = document.getElementById("adTableMount");
    mount.setAttribute("aria-busy", "true");
    mount.innerHTML =
      '<div class="state-box"><div class="spinner" aria-hidden="true"></div><h3>সদস্য তালিকা লোড হচ্ছে...</h3></div>';

    try {
      const client = getClient();
      const all = [];
      const pageSize = 1000;
      let from = 0;
      while (true) {
        const { data, error } = await client
          .from("members")
          .select("id, name, name_bn, name_en, blood_group, department_full, department_short, session, hall, phone, status, needs_review, review_note, notes, created_at, updated_at")
          .order("created_at", { ascending: false })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        const batch = data || [];
        all.push(...batch);
        if (batch.length < pageSize) break;
        from += pageSize;
      }
      state.members = all;
      updateStats();
      populateFilterDropdowns();
      refreshBulkOptions();
      applyFilters();
    } catch (err) {
      mount.innerHTML =
        '<div class="state-box"><h3>ডেটা লোড করা যায়নি</h3><p>Supabase সংযোগ ও আপনার অ্যাডমিন অনুমতি (admin_users) যাচাই করুন।</p></div>';
      showToast("ডেটা লোড করতে সমস্যা হয়েছে।", "error");
    } finally {
      mount.setAttribute("aria-busy", "false");
    }
  }

  function updateStats() {
    const list = state.members;
    document.getElementById("adStatTotal").textContent = toBnNum(list.length);
    document.getElementById("adStatApproved").textContent = toBnNum(
      list.filter((m) => m.status === "approved").length
    );
    document.getElementById("adStatPending").textContent = toBnNum(
      list.filter((m) => m.status === "pending").length
    );
    document.getElementById("adStatRejected").textContent = toBnNum(
      list.filter((m) => m.status === "rejected").length
    );
    document.getElementById("adStatPhone").textContent = toBnNum(
      list.filter((m) => Boolean(String(m.phone || "").trim())).length
    );
  }

  function fillSelect(id, placeholder, values, desc) {
    const el = document.getElementById(id);
    const prev = el.value;
    const uniq = Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
      desc ? b.localeCompare(a, "bn") : a.localeCompare(b, "bn")
    );
    el.innerHTML =
      '<option value="">' +
      esc(placeholder) +
      "</option>" +
      uniq.map((v) => '<option value="' + esc(v) + '">' + esc(v) + "</option>").join("");
    if (uniq.includes(prev)) el.value = prev;
  }

  function populateFilterDropdowns() {
    fillSelect("adSessionFilter", "সব সেশন", state.members.map((m) => (m.session || "").trim()), true);
    fillSelect("adHallFilter", "সব হল", state.members.map((m) => (m.hall || "").trim()), false);
    fillSelect("adDeptFilter", "সব ডিপার্টমেন্ট", state.members.map(deptFilterKey), false);
  }

  /* -------- Bulk ডিপার্টমেন্ট ফিক্স টুল -------- */
  function refreshBulkOptions() {
    const field = document.getElementById("bulkField").value;
    const select = document.getElementById("bulkMatchValue");
    const counts = new Map();
    for (const m of state.members) {
      const val = String(m[field] || "").trim();
      if (!val) continue;
      counts.set(val, (counts.get(val) || 0) + 1);
    }
    const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const prev = select.value;
    select.innerHTML =
      '<option value="">নির্বাচন করুন...</option>' +
      entries
        .map(([val, cnt]) => '<option value="' + esc(val) + '">' + esc(val) + " (" + toBnNum(cnt) + ")</option>")
        .join("");
    if (counts.has(prev)) select.value = prev;
    updateBulkCountHint();
  }

  function updateBulkCountHint() {
    const field = document.getElementById("bulkField").value;
    const val = document.getElementById("bulkMatchValue").value;
    const hint = document.getElementById("bulkMatchCount");
    if (!val) {
      hint.textContent = "ম্যাচিং রো দেখতে একটি মান সিলেক্ট করুন।";
      return;
    }
    const cnt = state.members.filter((m) => String(m[field] || "").trim() === val).length;
    hint.textContent = "মোট " + toBnNum(cnt) + "টি রো আপডেট হবে।";
  }

  async function applyBulkDepartmentFix() {
    const field = document.getElementById("bulkField").value;
    const matchVal = document.getElementById("bulkMatchValue").value;
    const newFull = document.getElementById("bulkNewFull").value.trim();

    if (!matchVal) {
      showToast("প্রথমে পরিবর্তনের জন্য একটি ডিপার্টমেন্ট মান সিলেক্ট করুন।", "warn");
      return;
    }
    if (!newFull) {
      showToast("নতুন পূর্ণরূপ (department_full) লিখুন।", "warn");
      document.getElementById("bulkNewFull").focus();
      return;
    }

    const targets = state.members.filter((m) => String(m[field] || "").trim() === matchVal);
    if (!targets.length) {
      showToast("কোনো ম্যাচিং রো পাওয়া যায়নি।", "warn");
      return;
    }

    const btn = document.getElementById("bulkApplyBtn");
    btn.disabled = true;
    btn.textContent = "আপডেট হচ্ছে...";
    try {
      const patch = { department_full: newFull };
      const client = getClient();
      const { error } = await client.from("members").update(patch).eq(field, matchVal);
      if (error) throw error;

      document.getElementById("bulkNewFull").value = "";
      showToast(toBnNum(targets.length) + "টি রো সফলভাবে আপডেট হয়েছে!", "success");
      await loadAllMembers();
    } catch (err) {
      showToast("বাল্ক আপডেট ব্যর্থ হয়েছে।", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "এক ক্লিকে আপডেট";
    }
  }

  /* -------- ফিল্টার ও টেবিল রেন্ডার -------- */
  function applyFilters() {
    const q = toEnDigits(document.getElementById("adSearch").value).toLowerCase().trim();
    const st = document.getElementById("adStatusFilter").value;
    const bg = document.getElementById("adBloodFilter").value;
    const sess = document.getElementById("adSessionFilter").value;
    const hall = document.getElementById("adHallFilter").value;
    const dept = document.getElementById("adDeptFilter").value;
    const ph = document.getElementById("adPhoneFilter").value;

    state.filtered = state.members.filter((m) => {
      if (st && m.status !== st) return false;
      if (bg && String(m.blood_group || "").trim().toUpperCase() !== bg) return false;
      if (sess && (m.session || "").trim() !== sess) return false;
      if (hall && (m.hall || "").trim() !== hall) return false;
      if (dept && deptFilterKey(m) !== dept) return false;
      const hasPhone = Boolean(String(m.phone || "").trim());
      if (ph === "has" && !hasPhone) return false;
      if (ph === "missing" && hasPhone) return false;
      if (q) {
        const hay = toEnDigits(
          [
            m.name,
            m.name_bn,
            m.name_en,
            m.phone,
            m.blood_group,
            m.department_full,
            m.department_short,
            m.session,
            m.hall,
            m.notes
          ].join(" ")
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("adResultsCount").innerHTML =
      "দেখানো হচ্ছে <strong>" +
      toBnNum(state.filtered.length) +
      "</strong> জন (মোট " +
      toBnNum(state.members.length) +
      " জন)";

    state.page = 1;
    renderTable();
  }

  function renderPhoneCell(rawPhone) {
    const raw = String(rawPhone || "").trim();
    if (!raw) return '<span class="form-hint">ফোন নেই</span>';
    const valid = normalizeValidBdPhone(raw);
    if (!valid) {
      return (
        '<span class="phone-number">' +
        esc(raw) +
        "</span>" +
        '<div class="phone-actions">' +
        '<button type="button" class="mini-btn" data-copy="' + esc(raw) + '">Copy</button>' +
        '<span class="form-hint">অস্পষ্ট ফরম্যাট</span>' +
        "</div>"
      );
    }
    const waNum = "88" + valid;
    return (
      '<span class="phone-number">' +
      esc(valid) +
      "</span>" +
      '<div class="phone-actions">' +
      '<button type="button" class="mini-btn" data-copy="' + esc(valid) + '">Copy</button>' +
      '<a class="mini-btn call" href="tel:' + esc(valid) + '">Call</a>' +
      '<a class="mini-btn sms" href="sms:' + esc(valid) + '">SMS</a>' +
      '<a class="mini-btn wa" href="https://wa.me/' + esc(waNum) + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' +
      "</div>"
    );
  }

  function renderTable() {
    const mount = document.getElementById("adTableMount");
    if (!state.filtered.length) {
      mount.innerHTML =
        '<div class="state-box"><h3>কোনো রেকর্ড পাওয়া যায়নি</h3><p>ফিল্টার পরিবর্তন করে আবার দেখুন।</p></div>';
      window.renderPager(mount, 0, state, renderTable);
      return;
    }

    const rows = window.pageSlice(state.filtered, state)
      .map((m) => {
        const stClass =
          m.status === "approved"
            ? "status-approved"
            : m.status === "rejected"
            ? "status-rejected"
            : "status-pending";
        const noteHtml = m.notes
          ? '<span class="note-preview">' + esc(m.notes.slice(0, 100)) + (m.notes.length > 100 ? "…" : "") + "</span>"
          : "";

        const displayPrimary = (m.name_bn || m.name || m.name_en || "-").trim();
        const displayEn = m.name_en && m.name_en !== displayPrimary ? '<span class="name-en-sub">' + esc(m.name_en) + "</span>" : "";
        return (
          "<tr>" +
          "<td><strong>" + esc(displayPrimary) + "</strong>" + displayEn + noteHtml + "</td>" +
          "<td>" + esc(m.blood_group || "-") + "</td>" +
          "<td>" + esc(deptDisplay(m)) + "</td>" +
          "<td>" + esc(m.session || "-") + "</td>" +
          "<td>" + esc(m.hall || "-") + "</td>" +
          '<td class="phone-cell">' + renderPhoneCell(m.phone) + "</td>" +
          '<td><span class="status-chip ' + stClass + '">' + statusLabel(m.status) + "</span>" + "</td>" +
          '<td><div class="row-actions">' +
          '<button type="button" class="mini-btn" data-edit="' + esc(m.id) + '">এডিট</button>' +
          (m.status !== "approved"
            ? '<button type="button" class="mini-btn wa" data-status="approved" data-id="' + esc(m.id) + '">Approve</button>'
            : "") +
          (m.status !== "rejected"
            ? '<button type="button" class="mini-btn" data-status="rejected" data-id="' + esc(m.id) + '">Reject</button>'
            : "") +
          '<button type="button" class="mini-btn" style="color:var(--danger);border-color:#fca5a5;" data-delete="' + esc(m.id) + '">Delete</button>' +
          "</div></td>" +
          "</tr>"
        );
      })
      .join("");

    mount.innerHTML =
      '<div class="table-wrap"><table class="dir-table admin-table">' +
      "<thead><tr>" +
      "<th>নাম ও নোট</th><th>রক্ত</th><th>ডিপার্টমেন্ট</th><th>সেশন</th><th>হল</th><th>ফোন ও যোগাযোগ</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th>" +
      "</tr></thead>" +
      "<tbody>" + rows + "</tbody>" +
      "</table></div>";
    window.renderPager(mount, state.filtered.length, state, renderTable);
  }

  /* -------- Bulk Copy & CSV Export (UTF-8 BOM) -------- */
  function getFilteredValidPhones() {
    const seen = new Set();
    const out = [];
    for (const m of state.filtered) {
      const p = normalizeValidBdPhone(m.phone);
      if (p && !seen.has(p)) {
        seen.add(p);
        out.push(p);
      }
    }
    return out;
  }

  function handleBulkCopy(sep, label) {
    const phones = getFilteredValidPhones();
    if (!phones.length) {
      showToast("ফিল্টার করা তালিকায় কোনো বৈধ ১১-ডিজিট ফোন নাম্বার নেই।", "warn");
      return;
    }
    copyText(phones.join(sep), toBnNum(phones.length) + "টি ইউনিক ফোন নাম্বার কপি হয়েছে (" + label + ")!");
  }

  function csvSafeCell(val) {
    let s = String(val == null ? "" : val);
    // Formula-injection প্রতিরোধ (যদি =, +, -, @ দিয়ে শুরু হয়)
    if (/^[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    if (!state.filtered.length) {
      showToast("এক্সপোর্ট করার মতো কোনো রেকর্ড নেই।", "warn");
      return;
    }
    const keepZero = document.getElementById("csvKeepZero").checked;
    const headers = [
      "name",
      "name_bn",
      "name_en",
      "blood_group",
      "department_full",
      "department_short",
      "session",
      "hall",
      "phone",
      "status",
      "notes"
    ];
    const lines = [headers.map(csvSafeCell).join(",")];
    for (const m of state.filtered) {
      const rawPhone = String(m.phone || "").trim();
      let phoneCell = csvSafeCell(rawPhone);
      if (keepZero && /^0\d+$/.test(rawPhone)) {
        // Excel-এ শুরুর 0 ধরে রাখার নিরাপদ ফর্মুলা-টেক্সট
        phoneCell = '"=""' + rawPhone + '"""';
      }
      lines.push(
        [
          csvSafeCell(m.name),
          csvSafeCell(m.name_bn),
          csvSafeCell(m.name_en),
          csvSafeCell(m.blood_group),
          csvSafeCell(m.department_full),
          csvSafeCell(m.department_short),
          csvSafeCell(m.session),
          csvSafeCell(m.hall),
          phoneCell,
          csvSafeCell(m.status),
          csvSafeCell(m.notes)
        ].join(",")
      );
    }

    const bom = "\uFEFF";
    const blob = new Blob([bom + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = "chandraboti_members_admin_" + stamp + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(toBnNum(state.filtered.length) + "টি রো UTF-8 BOM CSV হিসেবে ডাউনলোড হয়েছে।", "success");
  }

  /* -------- CRUD: যোগ, এডিট, Approve/Reject, Delete -------- */
  function openMemberModal(member) {
    state.lastFocus = document.activeElement;
    document.getElementById("memberFormError").classList.add("hidden");
    const isEdit = Boolean(member && member.id);
    document.getElementById("memberModalTitle").textContent = isEdit
      ? "সদস্য তথ্য সম্পাদনা"
      : "নতুন সদস্য যোগ করুন";
    document.getElementById("mId").value = isEdit ? member.id : "";
    document.getElementById("mNameBn").value = isEdit ? member.name_bn || "" : "";
    document.getElementById("mNameEn").value = isEdit ? member.name_en || "" : "";
    document.getElementById("mName").value = isEdit ? member.name || "" : "";
    document.getElementById("mBlood").value = isEdit ? member.blood_group || "" : "";
    document.getElementById("mSession").value = isEdit ? member.session || "" : "";
    document.getElementById("mDeptFull").value = isEdit ? member.department_full || "" : "";
    document.getElementById("mDeptShort").value = isEdit ? member.department_short || "" : "";
    document.getElementById("mHall").value = isEdit ? member.hall || "" : "";
    document.getElementById("mPhone").value = isEdit ? member.phone || "" : "";
    document.getElementById("mStatus").value = isEdit ? member.status || "pending" : "approved";
    document.getElementById("mNotes").value = isEdit ? member.notes || "" : "";

    document.getElementById("memberModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => document.getElementById("mNameBn").focus(), 40);
  }

  function closeMemberModal() {
    document.getElementById("memberModal").classList.add("hidden");
    document.body.style.overflow = "";
    if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  }

  async function saveMember(e) {
    e.preventDefault();
    const errBox = document.getElementById("memberFormError");
    errBox.classList.add("hidden");
    const id = document.getElementById("mId").value.trim();
    const nameBn = document.getElementById("mNameBn").value.trim();
    const nameEn = document.getElementById("mNameEn").value.trim();
    const nameFallback = document.getElementById("mName").value.trim();
    const name = nameFallback || nameBn || nameEn;
    if (name.length < 1) {
      errBox.textContent = "বাংলা, ইংরেজি অথবা মূল নামগুলোর মধ্যে অন্তত একটি দিন।";
      errBox.classList.remove("hidden");
      return;
    }

    const rawPhone = toEnDigits(document.getElementById("mPhone").value).trim();
    const normPhone = normalizeValidBdPhone(rawPhone) || rawPhone;

    autoNormalizeAdminDept();
    autoNormalizeAdminHall();
    const payload = {
      name: name,
      name_bn: nameBn,
      name_en: nameEn,
      blood_group: document.getElementById("mBlood").value.trim(),
      session: toEnDigits(document.getElementById("mSession").value).trim(),
      department_full: document.getElementById("mDeptFull").value.trim(),
      department_short: document.getElementById("mDeptShort").value.trim(),
      hall: document.getElementById("mHall").value.trim(),
      phone: normPhone,
      status: document.getElementById("mStatus").value,
      needs_review: false,
      notes: document.getElementById("mNotes").value.trim()
    };

    const btn = document.getElementById("saveMemberBtn");
    btn.disabled = true;
    btn.textContent = "সংরক্ষণ হচ্ছে...";
    try {
      const client = getClient();
      if (id) {
        const { error } = await client.from("members").update(payload).eq("id", id);
        if (error) throw error;
        showToast("সদস্য তথ্য সফলভাবে আপডেট হয়েছে।", "success");
      } else {
        const { error } = await client.from("members").insert([payload]);
        if (error) throw error;
        showToast("নতুন সদস্য সফলভাবে যুক্ত হয়েছে।", "success");
      }
      closeMemberModal();
      await loadAllMembers();
    } catch (err) {
      errBox.textContent = "সংরক্ষণ করা যায়নি। ডেটা ও অ্যাডমিন অনুমতি যাচাই করুন।";
      errBox.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "সংরক্ষণ করুন";
    }
  }

  async function quickStatusUpdate(id, newStatus) {
    try {
      const client = getClient();
      const { error } = await client.from("members").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
      showToast("স্ট্যাটাস '" + statusLabel(newStatus) + "' হিসেবে আপডেট হয়েছে।", "success");
      await loadAllMembers();
    } catch (err) {
      showToast("স্ট্যাটাস পরিবর্তন করা যায়নি।", "error");
    }
  }

  function openDeleteModal(member) {
    state.deleteId = member.id;
    state.lastFocus = document.activeElement;
    document.getElementById("deleteMemberName").textContent = member.name;
    document.getElementById("deleteModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => document.getElementById("cancelDeleteBtn").focus(), 40);
  }

  function closeDeleteModal() {
    state.deleteId = null;
    document.getElementById("deleteModal").classList.add("hidden");
    document.body.style.overflow = "";
    if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  }

  async function confirmDelete() {
    if (!state.deleteId) return;
    const btn = document.getElementById("confirmDeleteBtn");
    btn.disabled = true;
    try {
      const client = getClient();
      const { error } = await client.from("members").delete().eq("id", state.deleteId);
      if (error) throw error;
      closeDeleteModal();
      showToast("রেকর্ডটি স্থায়ীভাবে মুছে ফেলা হয়েছে।", "success");
      await loadAllMembers();
    } catch (err) {
      showToast("ডিলিট করা যায়নি।", "error");
    } finally {
      btn.disabled = false;
    }
  }

  function resetFilters() {
    document.getElementById("adSearch").value = "";
    document.getElementById("adStatusFilter").value = "";
    document.getElementById("adBloodFilter").value = "";
    document.getElementById("adSessionFilter").value = "";
    document.getElementById("adHallFilter").value = "";
    document.getElementById("adDeptFilter").value = "";
    document.getElementById("adPhoneFilter").value = "";
    applyFilters();
  }

  /* -------- অ্যাডমিন তালিকা ও যোগ -------- */
  async function loadAdmins() {
    const box = document.getElementById("adminList");
    const { data, error } = await getClient().rpc("list_admins");
    box.innerHTML = error
      ? "<li>তালিকা দেখতে আগে ডাটাবেস আপডেট SQL চালাতে হবে।</li>"
      : (data || []).map((a) => "<li>" + esc(a.email) + "</li>").join("");
  }

  async function handleAddAdmin(e) {
    e.preventDefault();
    const input = document.getElementById("newAdminEmail");
    const email = input.value.trim();
    if (!email) return;
    if (!window.confirm(email + " - একে অ্যাডমিন করলে সব সদস্যের ফোন নম্বর দেখতে ও তথ্য মুছতে পারবেন। করবেন?")) return;
    const { data, error } = await getClient().rpc("add_admin", { target_email: email });
    if (error) return showToast("যোগ করা যায়নি। ডাটাবেস আপডেট SQL চালানো হয়েছে কিনা দেখুন।", "error");
    if (data === "no_user") return showToast("এই ইমেইলের ইউজার নেই। আগে Supabase-এ ইউজার তৈরি করুন।", "warn");
    input.value = "";
    showToast("অ্যাডমিন যোগ হয়েছে।", "success");
    await loadAdmins();
  }

  function togglePassword() {
    const input = document.getElementById("loginPassword");
    const btn = document.getElementById("togglePasswordBtn");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "লুকান" : "দেখুন";
    btn.setAttribute("aria-pressed", String(show));
  }

  // PDF: ফিল্টার করা সবাইকে এক তালিকায় প্রিন্ট ডায়ালগে পাঠায়
  function printPdf() {
    if (!state.filtered.length) return showToast("প্রিন্ট করার মতো কেউ নেই।", "warn");
    const size = state.pageSize;
    const page = state.page;
    state.pageSize = state.filtered.length;
    renderTable();
    window.addEventListener("afterprint", () => {
      state.pageSize = size;
      state.page = page;
      renderTable();
    }, { once: true });
    window.print();
  }

  function bindEvents() {
    document.getElementById("printPdfBtn").addEventListener("click", printPdf);
    document.getElementById("addAdminForm").addEventListener("submit", handleAddAdmin);
    document.getElementById("togglePasswordBtn").addEventListener("click", togglePassword);
    document.getElementById("loginForm").addEventListener("submit", handleLogin);
    document.getElementById("logoutBtn").addEventListener("click", handleLogout);
    document.getElementById("adAddBtn").addEventListener("click", () => openMemberModal(null));
    document.getElementById("adRefreshBtn").addEventListener("click", loadAllMembers);
    document.getElementById("adResetBtn").addEventListener("click", resetFilters);

    ["adSearch", "adStatusFilter", "adBloodFilter", "adSessionFilter", "adHallFilter", "adDeptFilter", "adPhoneFilter"].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener(id === "adSearch" ? "input" : "change", applyFilters);
    });

    document.getElementById("bulkField").addEventListener("change", refreshBulkOptions);
    document.getElementById("bulkMatchValue").addEventListener("change", updateBulkCountHint);
    document.getElementById("bulkApplyBtn").addEventListener("click", applyBulkDepartmentFix);

    document.getElementById("bulkCopyCommaBtn").addEventListener("click", () => handleBulkCopy(", ", "কমা-সেপারেটেড"));
    document.getElementById("bulkCopyNewlineBtn").addEventListener("click", () => handleBulkCopy("\n", "নতুন লাইন"));
    document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);

    document.getElementById("closeMemberModal").addEventListener("click", closeMemberModal);
    document.getElementById("cancelMemberModal").addEventListener("click", closeMemberModal);
    document.getElementById("memberModal").addEventListener("click", (e) => {
      if (e.target.id === "memberModal") closeMemberModal();
    });
    document.getElementById("memberForm").addEventListener("submit", saveMember);
    document.getElementById("mDeptFull").addEventListener("blur", autoNormalizeAdminDept);
    document.getElementById("mDeptFull").addEventListener("change", autoNormalizeAdminDept);
    document.getElementById("mHall").addEventListener("blur", autoNormalizeAdminHall);
    document.getElementById("mHall").addEventListener("change", autoNormalizeAdminHall);
    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

    document.getElementById("closeDeleteModal").addEventListener("click", closeDeleteModal);
    document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
    document.getElementById("deleteModal").addEventListener("click", (e) => {
      if (e.target.id === "deleteModal") closeDeleteModal();
    });
    document.getElementById("confirmDeleteBtn").addEventListener("click", confirmDelete);

    document.getElementById("adTableMount").addEventListener("click", (e) => {
      const copyBtn = e.target.closest("[data-copy]");
      if (copyBtn) {
        copyText(copyBtn.getAttribute("data-copy"), "ফোন নাম্বার কপি হয়েছে!");
        return;
      }
      const editBtn = e.target.closest("[data-edit]");
      if (editBtn) {
        const m = state.members.find((x) => x.id === editBtn.getAttribute("data-edit"));
        if (m) openMemberModal(m);
        return;
      }
      const stBtn = e.target.closest("[data-status]");
      if (stBtn) {
        quickStatusUpdate(stBtn.getAttribute("data-id"), stBtn.getAttribute("data-status"));
        return;
      }
      const delBtn = e.target.closest("[data-delete]");
      if (delBtn) {
        const m = state.members.find((x) => x.id === delBtn.getAttribute("data-delete"));
        if (m) openDeleteModal(m);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!document.getElementById("memberModal").classList.contains("hidden")) closeMemberModal();
      if (!document.getElementById("deleteModal").classList.contains("hidden")) closeDeleteModal();
    });
  }

  async function init() {
    document.getElementById("adminOrgTitle").textContent =
      (CFG.ORG_NAME || "চন্দ্রাবতী") + " - অ্যাডমিন প্যানেল";
    syncThemeButton();
    bindEvents();
    loadDuReferenceForAdmin();

    if (!isConfigured()) {
      document.getElementById("configWarning").classList.remove("hidden");
      document.getElementById("loginSubmitBtn").disabled = true;
      return;
    }

    const client = getClient();
    if (!client) return;
    const { data } = await client.auth.getSession();
    if (data && data.session) {
      await verifyAdminAndEnter(data.session);
    } else {
      showLoginView();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
