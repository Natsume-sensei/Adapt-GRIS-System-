/* ADAPT-GRIS System — Vanilla JS standalone version
   Backend API: window.ADAPT_CONFIG.BACKEND_URL (+ /api)
*/
(function () {
  const API = window.ADAPT_CONFIG.BACKEND_URL + "/api";

  // ====== CONSTANTS ======
  const CONSTRUCTS = {
    ATT: ["att1", "att2", "att3"],
    SN:  ["sn1",  "sn2",  "sn3"],
    PBC: ["pbc1", "pbc2", "pbc3"],
    INT: ["int1", "int2", "int3"],
    BEH: ["beh1", "beh2", "beh3"],
    CR:  ["cr1",  "cr2",  "cr3", "cr4"],
  };
  const ALL_ITEMS = Object.values(CONSTRUCTS).flat();
  const LABELS = {
    ATT: "Sikap", SN: "Norma Subjektif", PBC: "Kontrol Perilaku",
    INT: "Intensi", BEH: "Perilaku", CR: "Resiliensi Komunitas",
  };
  const ITEM_Q = {
    att1: "Saya yakin tindakan kesiapsiagaan bencana adalah hal yang baik.",
    att2: "Saya merasa kesiapsiagaan bencana sangat bermanfaat bagi keluarga saya.",
    att3: "Menurut saya, kesiapsiagaan bencana adalah tindakan yang bijak.",
    sn1: "Keluarga saya mendukung saya untuk melakukan kesiapsiagaan bencana.",
    sn2: "Tetangga & komunitas saya melakukan kesiapsiagaan bencana.",
    sn3: "Tokoh masyarakat di lingkungan saya mendorong kesiapsiagaan bencana.",
    pbc1: "Saya memiliki sumber daya untuk melakukan kesiapsiagaan bencana.",
    pbc2: "Saya tahu bagaimana cara melakukan kesiapsiagaan bencana.",
    pbc3: "Saya mampu mengendalikan keputusan terkait kesiapsiagaan bencana.",
    int1: "Saya berniat melakukan kesiapsiagaan bencana dalam waktu dekat.",
    int2: "Saya berencana menyiapkan tas siaga bencana untuk keluarga.",
    int3: "Saya akan mengikuti pelatihan kesiapsiagaan bencana jika tersedia.",
    beh1: "Saya telah menyiapkan rencana evakuasi keluarga.",
    beh2: "Saya rutin mengikuti informasi peringatan dini bencana.",
    beh3: "Saya telah menyimpan persediaan darurat (makanan, P3K, dokumen).",
    cr1: "Komunitas saya saling membantu saat menghadapi bencana.",
    cr2: "Komunitas saya cepat pulih setelah terkena bencana.",
    cr3: "Komunitas saya memiliki sistem informasi peringatan dini yang baik.",
    cr4: "Komunitas saya memiliki kemampuan kolektif menghadapi bencana.",
  };
  const DEFAULT_PATHS = {
    INT: { ATT: 0.35, SN: 0.25, PBC: 0.30 },
    BEH: { INT: 0.55, PBC: 0.20 },
    CR:  { BEH: 0.65 },
  };
  const NAV = [
    { hash: "#/", label: "Beranda", render: viewLanding },
    { hash: "#/simulasi", label: "Simulasi", render: viewSimulation },
    { hash: "#/kuesioner", label: "Kuesioner", render: viewQuestionnaire },
    { hash: "#/upload", label: "Upload Data", render: viewUpload },
    { hash: "#/analisis", label: "Analisis", render: viewAnalysis },
    { hash: "#/responden", label: "Responden", render: viewRespondents },
    { hash: "#/metodologi", label: "Metodologi", render: viewMethodology },
  ];

  // ====== UTILS ======
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, attrs = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k === "on") for (const [evt, fn] of Object.entries(v)) e.addEventListener(evt, fn);
      else if (k === "dataset") for (const [dk, dv] of Object.entries(v)) e.dataset[dk] = dv;
      else if (v !== undefined && v !== null) e.setAttribute(k, v);
    }
    for (const c of children.flat()) {
      if (c == null) continue;
      e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return e;
  };
  const toast = (msg, type = "info") => {
    const t = el("div", { class: `toast-item toast-${type}` }, msg);
    $("#toast").appendChild(t);
    setTimeout(() => t.remove(), 3500);
  };
  const fmt = (n, d = 3) => (typeof n === "number" && isFinite(n) ? n.toFixed(d) : "—");

  async function apiFetch(path, opts = {}) {
    const res = await fetch(API + path, { ...opts });
    if (!res.ok) {
      let detail = `${res.status}`;
      try { const j = await res.json(); detail = j.detail || JSON.stringify(j); } catch (e) {}
      throw new Error(detail);
    }
    const ct = res.headers.get("content-type") || "";
    return ct.includes("application/json") ? res.json() : res.blob();
  }

  // ====== ROUTER ======
  function renderNav() {
    const nav = $("#nav");
    const navM = $("#nav-mobile");
    nav.innerHTML = "";
    navM.innerHTML = "";
    const current = window.location.hash || "#/";
    NAV.forEach((n) => {
      const link = el("a", {
        href: n.hash,
        class: "nav-link" + (current === n.hash ? " active" : ""),
        "data-testid": "nav-" + n.label.toLowerCase().replace(/\s/g, "-"),
      }, n.label);
      nav.appendChild(link);
      const mlink = el("a", {
        href: n.hash,
        class: "nav-mobile-link" + (current === n.hash ? " active" : ""),
      }, n.label);
      navM.appendChild(mlink);
    });
  }

  function router() {
    const hash = window.location.hash || "#/";
    const route = NAV.find((n) => n.hash === hash) || NAV[0];
    const app = $("#app");
    app.innerHTML = "";
    renderNav();
    try {
      const result = route.render(app);
      if (result instanceof Promise) result.catch((e) => toast("Error: " + e.message, "error"));
    } catch (e) {
      app.appendChild(el("div", { class: "text-red-600" }, "Render error: " + e.message));
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", router);

  // ====== VIEWS ======
  function viewLanding(root) {
    const hero = el("section", { class: "relative overflow-hidden rounded-2xl border border-border bg-white px-8 md:px-16 py-16 md:py-24" },
      el("span", { class: "font-mono text-xs uppercase tracking-widest text-primary" }, "ADAPT-GRIS System · Luaran Disertasi"),
      el("h1", { class: "font-display text-4xl sm:text-5xl lg:text-6xl mt-3 leading-tight" },
        el("span", { class: "text-primary" }, "Adaptive Ecosystem"), " & Group Resilience Simulation"),
      el("p", { class: "text-base md:text-lg text-muted-foreground mt-5 max-w-2xl" },
        "Platform pemodelan SEM berbasis Theory of Planned Behavior terhadap Disaster Community Resilience. ",
        "Estimasi koefisien jalur dari data primer realtime di lapangan, lalu jalankan simulasi what-if untuk melihat ",
        "dampak Sikap, Norma Subjektif, dan Kontrol Perilaku terhadap Resiliensi Komunitas."),
      el("div", { class: "mt-6 rounded-md border border-border bg-white px-4 py-3 text-sm max-w-2xl" },
        el("div", { class: "font-mono text-[10px] uppercase tracking-widest text-primary mb-1" }, "Tim Peneliti"),
        el("ol", { class: "list-decimal pl-5 space-y-0.5" },
          el("li", {}, "Feryl Ilyasa"),
          el("li", {}, "Prof. Dr. Henita Rahmayanti, M.Si."),
          el("li", {}, "Prof. Dr. Ir. Bagus Sumargo, M.Si."))),
      el("div", { class: "flex flex-wrap gap-3 mt-8" },
        link("#/simulasi", "Mulai Simulasi", "btn btn-primary btn-lg"),
        link("#/kuesioner", "Isi Kuesioner Lapangan", "btn btn-outline btn-lg"),
        link("#/analisis", "Lihat Hasil Analisis", "btn btn-ghost btn-lg"))
    );
    root.appendChild(hero);

    const features = el("section", { class: "grid md:grid-cols-3 gap-6 mt-10" },
      featureCard("Data Primer Realtime", "Kumpulkan respons lapangan via form Likert online, atau unggah CSV/Excel hasil survei. Data tersimpan dan langsung dianalisis."),
      featureCard("Estimasi PLS-SEM", "Path coefficient, R², SRMR, NFI, bootstrap, indirect effects, HTMT, MGA. Tanpa software statistik eksternal."),
      featureCard("Simulasi What-If", "Geser slider Sikap/Norma/PBC, saksikan perubahan Intensi, Perilaku, dan Resiliensi Komunitas secara real-time."),
    );
    root.appendChild(features);

    const grid = el("section", { class: "rounded-2xl border border-border bg-white p-8 md:p-12 mt-10" },
      el("h2", { class: "font-display text-3xl md:text-4xl" }, "Konstruk Model"),
      el("p", { class: "text-muted-foreground mt-2" }, "TPB klasik (Ajzen, 1991) dengan outcome Disaster Community Resilience."),
      el("div", { class: "grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6" },
        ...Object.entries(LABELS).map(([k, l]) =>
          el("div", { class: "rounded-md border border-border bg-muted/40 p-4 node-card" },
            el("div", { class: "font-mono text-xs text-primary" }, k),
            el("div", { class: "font-display text-lg mt-1" }, l))))
    );
    root.appendChild(grid);
  }

  function featureCard(title, body) {
    return el("div", { class: "rounded-2xl border border-border bg-white p-6 node-card" },
      el("h3", { class: "font-display text-xl" }, title),
      el("p", { class: "text-sm text-muted-foreground mt-2" }, body));
  }
  function link(href, label, cls) { return el("a", { href, class: cls }, label); }

  // ----- SIMULATION -----
  function viewSimulation(root) {
    const state = { att: 3.5, sn: 3.5, pbc: 3.5, paths: structuredClone(DEFAULT_PATHS), source: "default" };

    const computed = () => {
      const z = (v) => v - 3;
      const zATT = z(state.att), zSN = z(state.sn), zPBC = z(state.pbc);
      const zINT = state.paths.INT.ATT*zATT + state.paths.INT.SN*zSN + state.paths.INT.PBC*zPBC;
      const zBEH = state.paths.BEH.INT*zINT + state.paths.BEH.PBC*zPBC;
      const zCR  = state.paths.CR.BEH*zBEH;
      const back = (v) => Math.max(1, Math.min(5, v+3));
      return { INT: back(zINT), BEH: back(zBEH), CR: back(zCR) };
    };

    const header = el("div", { class: "flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6" },
      el("div", {},
        el("span", { class: "font-mono text-xs uppercase tracking-widest text-primary" }, "Simulasi What-If"),
        el("h1", { class: "font-display text-4xl md:text-5xl mt-2" }, "Pemodelan Interaktif"),
        el("p", { class: "text-muted-foreground mt-2 max-w-2xl" },
          "Geser nilai konstruk eksogen untuk melihat dampaknya terhadap Intensi, Perilaku, dan Resiliensi Komunitas.")),
      el("div", { class: "flex flex-wrap gap-2" },
        el("span", { class: "badge badge-outline", id: "src-badge" }, "Sumber β: " + state.source),
        el("button", { class: "btn btn-outline btn-sm", on: { click: loadFromAnalysis } }, "Pakai β Hasil Estimasi"),
        el("button", { class: "btn btn-outline btn-sm", on: { click: () => { state.paths = structuredClone(DEFAULT_PATHS); state.source = "default"; redraw(); } } }, "β Default"),
        el("button", { class: "btn btn-ghost btn-sm", on: { click: () => { state.att = 3.5; state.sn = 3.5; state.pbc = 3.5; redraw(); } } }, "Reset Slider"))
    );
    root.appendChild(header);

    const layout = el("div", { class: "grid lg:grid-cols-12 gap-6" });
    root.appendChild(layout);

    const diagramCard = el("div", { class: "card lg:col-span-7" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Diagram Jalur SEM")),
      el("div", { class: "card-body" },
        el("div", { id: "diagram-mount" }),
        el("p", { class: "text-xs text-muted-foreground mt-3" }, "Label pada anak panah = koefisien β. Warna terakota = efek negatif. Ketebalan = besaran.")));
    layout.appendChild(diagramCard);

    const side = el("div", { class: "lg:col-span-5 space-y-6" });
    layout.appendChild(side);

    function sliderRow(label, key) {
      const row = el("div", {},
        el("div", { class: "flex items-center justify-between mb-2" },
          el("span", { class: "text-sm font-medium" }, label),
          el("span", { class: "font-mono text-sm text-primary", id: "v-" + key }, state[key].toFixed(2))),
        el("input", {
          type: "range", min: "1", max: "5", step: "0.05",
          value: state[key], class: "range",
          on: { input: (e) => { state[key] = parseFloat(e.target.value); redraw(); } }
        }),
        el("div", { class: "flex justify-between text-[10px] text-muted-foreground mt-1 font-mono" },
          el("span", {}, "1 · Sangat Rendah"),
          el("span", {}, "5 · Sangat Tinggi"))
      );
      return row;
    }

    const inputCard = el("div", { class: "card" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Variabel Eksogen")),
      el("div", { class: "card-body space-y-6" },
        sliderRow("Sikap (ATT)", "att"),
        sliderRow("Norma Subjektif (SN)", "sn"),
        sliderRow("Kontrol Perilaku (PBC)", "pbc")));
    side.appendChild(inputCard);

    const outCard = el("div", { class: "card" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Variabel Endogen (Terprediksi)")),
      el("div", { class: "card-body grid grid-cols-3 gap-4", id: "out-mount" })
    );
    side.appendChild(outCard);

    const pathsCard = el("div", { class: "card" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Koefisien Jalur Aktif (β)")),
      el("div", { class: "card-body font-mono text-sm space-y-1", id: "paths-mount" })
    );
    side.appendChild(pathsCard);

    function redraw() {
      $("#v-att").textContent = state.att.toFixed(2);
      $("#v-sn").textContent  = state.sn.toFixed(2);
      $("#v-pbc").textContent = state.pbc.toFixed(2);
      $("#src-badge").textContent = "Sumber β: " + state.source;

      const c = computed();
      const out = $("#out-mount"); out.innerHTML = "";
      ["INT", "BEH", "CR"].forEach((k) => {
        out.appendChild(el("div", { class: "rounded-md border border-border bg-muted/40 p-4" },
          el("div", { class: "text-xs text-muted-foreground" }, LABELS[k]),
          el("div", { class: "font-display text-3xl mt-1" }, c[k].toFixed(2)),
          el("div", { class: "font-mono text-[10px] text-primary mt-1" }, k + " · 1–5")));
      });

      const pm = $("#paths-mount"); pm.innerHTML = "";
      Object.entries(state.paths).forEach(([target, preds]) => {
        Object.entries(preds).forEach(([p, v]) => {
          pm.appendChild(el("div", { class: "flex justify-between border-b border-border/40 py-1" },
            el("span", {}, `${p} → ${target}`),
            el("span", {}, v.toFixed(3))));
        });
      });

      const values = { ATT: state.att, SN: state.sn, PBC: state.pbc, ...c };
      const diag = $("#diagram-mount"); diag.innerHTML = "";
      diag.appendChild(buildDiagramSVG(values, state.paths));
    }
    redraw();

    async function loadFromAnalysis() {
      try {
        const r = await apiFetch("/latest-analysis");
        if (!r.available) { toast("Belum ada hasil analisis. Jalankan analisis dulu.", "error"); return; }
        const sm = r.result.structural_model;
        const p = {};
        Object.entries(sm).forEach(([t, info]) => {
          p[t] = {}; info.predictors.forEach((pr) => { p[t][pr] = info.coefficients[pr]; });
        });
        state.paths = p; state.source = "dari_analisis_terbaru";
        toast("Koefisien jalur dimuat dari analisis terbaru", "success");
        redraw();
      } catch (e) { toast("Gagal memuat: " + e.message, "error"); }
    }
    // try auto-load
    loadFromAnalysis().catch(() => {});
  }

  function buildDiagramSVG(values, paths, significance = {}) {
    const nodes = {
      ATT: { x: 80,  y: 80,  label: "Sikap" },
      SN:  { x: 80,  y: 230, label: "Norma Subjektif" },
      PBC: { x: 80,  y: 380, label: "Kontrol Perilaku" },
      INT: { x: 360, y: 155, label: "Intensi" },
      BEH: { x: 360, y: 305, label: "Perilaku" },
      CR:  { x: 640, y: 230, label: "Resiliensi Komunitas" },
    };
    const NW = 150, NH = 64;
    const c = (n) => ({ x: n.x + NW/2, y: n.y + NH/2 });
    const edges = [
      ["ATT", "INT"], ["SN", "INT"], ["PBC", "INT"],
      ["INT", "BEH"], ["PBC", "BEH"], ["BEH", "CR"],
    ];
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 820 480");
    svg.setAttribute("class", "w-full h-auto");
    svg.style.minWidth = "600px";
    svg.innerHTML = `
      <defs>
        <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
          <path d="M0,0 L10,5 L0,10 Z" fill="#2F4F4F" />
        </marker>
        <marker id="arrow-muted" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
          <path d="M0,0 L10,5 L0,10 Z" fill="#A3B18A" />
        </marker>
      </defs>`;

    edges.forEach(([from, to]) => {
      const a = c(nodes[from]), b = c(nodes[to]);
      const beta = paths?.[to]?.[from] ?? 0;
      const sig = significance?.[to]?.[from];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      const pad = 80;
      const x1 = a.x + (dx/L)*pad, y1 = a.y + (dy/L)*pad;
      const x2 = b.x - (dx/L)*pad, y2 = b.y - (dy/L)*pad;
      const mx = (x1+x2)/2, my = (y1+y2)/2 - 8;
      const sw = Math.min(6, 1 + Math.abs(beta)*8);
      const color = beta < 0 ? "#D97757" : "#2F4F4F";

      const ln = document.createElementNS(NS, "line");
      ln.setAttribute("x1", x1); ln.setAttribute("y1", y1);
      ln.setAttribute("x2", x2); ln.setAttribute("y2", y2);
      ln.setAttribute("stroke", sig === false ? "#A3B18A" : color);
      ln.setAttribute("stroke-opacity", sig === false ? "0.55" : "0.95");
      ln.setAttribute("stroke-width", sw);
      if (sig === false) ln.setAttribute("stroke-dasharray", "6 4");
      ln.setAttribute("marker-end", sig === false ? "url(#arrow-muted)" : "url(#arrow)");
      svg.appendChild(ln);

      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", mx-28); rect.setAttribute("y", my-11);
      rect.setAttribute("width", 56); rect.setAttribute("height", 20);
      rect.setAttribute("rx", 4); rect.setAttribute("fill", "white");
      rect.setAttribute("stroke", "#DCDCDA");
      svg.appendChild(rect);

      const tx = document.createElementNS(NS, "text");
      tx.setAttribute("x", mx); tx.setAttribute("y", my+4);
      tx.setAttribute("text-anchor", "middle"); tx.setAttribute("font-size", "12");
      tx.setAttribute("font-family", "JetBrains Mono, monospace");
      tx.setAttribute("fill", beta < 0 ? "#D97757" : "#2F4F4F");
      tx.textContent = "β=" + beta.toFixed(2);
      svg.appendChild(tx);
    });

    Object.entries(nodes).forEach(([key, n]) => {
      const v = values?.[key] ?? 3;
      const intensity = Math.max(0, Math.min(1, (v-1)/4));
      const r = Math.round(47 + (255-47)*(1-intensity)*0.4);
      const g = Math.round(79 + (255-79)*(1-intensity)*0.4);
      const b = Math.round(79 + (255-79)*(1-intensity)*0.4);

      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", n.x); rect.setAttribute("y", n.y);
      rect.setAttribute("width", NW); rect.setAttribute("height", NH);
      rect.setAttribute("rx", 8); rect.setAttribute("fill", `rgb(${r},${g},${b})`);
      rect.setAttribute("stroke", "#1A1A1A"); rect.setAttribute("stroke-opacity", "0.15");
      svg.appendChild(rect);

      const t1 = document.createElementNS(NS, "text");
      t1.setAttribute("x", n.x + NW/2); t1.setAttribute("y", n.y + 26);
      t1.setAttribute("text-anchor", "middle"); t1.setAttribute("font-size", "13");
      t1.setAttribute("font-family", "Cabinet Grotesk, IBM Plex Sans");
      t1.setAttribute("font-weight", "700"); t1.setAttribute("fill", "#FFFFFF");
      t1.textContent = n.label;
      svg.appendChild(t1);

      const t2 = document.createElementNS(NS, "text");
      t2.setAttribute("x", n.x + NW/2); t2.setAttribute("y", n.y + 48);
      t2.setAttribute("text-anchor", "middle"); t2.setAttribute("font-size", "14");
      t2.setAttribute("font-family", "JetBrains Mono, monospace");
      t2.setAttribute("fill", "#FFFFFF"); t2.setAttribute("opacity", "0.95");
      t2.textContent = key + " · " + Number(v).toFixed(2);
      svg.appendChild(t2);
    });

    return svg;
  }

  // ----- QUESTIONNAIRE -----
  function viewQuestionnaire(root) {
    const profile = { nama: "", usia: "", jenis_kelamin: "", lokasi: "", pendidikan: "", jenis_bencana: "" };
    const responses = {};

    root.appendChild(el("div", { class: "max-w-3xl mx-auto" },
      el("span", { class: "font-mono text-xs uppercase tracking-widest text-primary" }, "Form Lapangan"),
      el("h1", { class: "font-display text-4xl md:text-5xl mt-2" }, "Kuesioner Penelitian"),
      el("p", { class: "text-muted-foreground mt-2" }, "Skala Likert 1–5. Jawab sesuai kondisi Anda yang sebenarnya. Data anonim untuk pemodelan SEM TPB-Resiliensi.")
    ));

    const wrap = el("div", { class: "max-w-3xl mx-auto space-y-6 mt-8" });
    root.appendChild(wrap);

    // identity card
    const idCard = el("div", { class: "card" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Identitas Responden")),
      el("div", { class: "card-body grid md:grid-cols-2 gap-4" })
    );
    const idBody = idCard.querySelector(".card-body");
    const fields = [
      ["nama", "Nama (opsional)", "text"], ["usia", "Usia", "number"],
      ["lokasi", "Lokasi/Kabupaten", "text"]
    ];
    fields.forEach(([k, l, t]) => {
      idBody.appendChild(el("div", {},
        el("label", { class: "text-sm" }, l),
        el("input", { class: "input mt-1", type: t, on: { input: (e) => profile[k] = e.target.value } })));
    });
    const selects = [
      ["jenis_kelamin", "Jenis Kelamin", ["L", "P"], { L: "Laki-laki", P: "Perempuan" }],
      ["pendidikan", "Pendidikan", ["SD", "SMP", "SMA", "Diploma", "S1", "S2", "S3"]],
      ["jenis_bencana", "Jenis Bencana", ["Banjir", "Gempa", "Tsunami", "Longsor", "Gunung Berapi", "Kebakaran", "Lainnya"]],
    ];
    selects.forEach(([k, l, opts, mapping]) => {
      const sel = el("select", { class: "select mt-1", on: { change: (e) => profile[k] = e.target.value } },
        el("option", { value: "" }, "Pilih"),
        ...opts.map((o) => el("option", { value: o }, mapping ? mapping[o] : o)));
      idBody.appendChild(el("div", {}, el("label", { class: "text-sm" }, l), sel));
    });
    wrap.appendChild(idCard);

    // construct cards
    Object.entries(CONSTRUCTS).forEach(([c, items]) => {
      const card = el("div", { class: "card" },
        el("div", { class: "card-header" },
          el("h3", { class: "card-title flex items-center justify-between" },
            el("span", {}, LABELS[c]),
            el("span", { class: "font-mono text-xs text-primary" }, c))),
        el("div", { class: "card-body space-y-6" })
      );
      const body = card.querySelector(".card-body");
      items.forEach((it) => {
        const q = el("div", {});
        q.appendChild(el("div", { class: "text-sm mb-3" },
          el("span", { class: "font-mono text-xs text-muted-foreground mr-2" }, it.toUpperCase()),
          ITEM_Q[it]));
        const grid = el("div", { class: "grid grid-cols-5 gap-2" });
        [1, 2, 3, 4, 5].forEach((v) => {
          const labels = ["Sangat Tidak Setuju", "Tidak Setuju", "Netral", "Setuju", "Sangat Setuju"];
          const opt = el("button", { type: "button", class: "likert-opt", "data-v": v },
            el("div", { class: "num" }, v),
            el("div", { class: "mt-1 leading-tight" }, labels[v-1]));
          opt.addEventListener("click", () => {
            responses[it] = v;
            [...grid.children].forEach((x) => x.classList.remove("active"));
            opt.classList.add("active");
            $("#filled-count").textContent = `${Object.keys(responses).length}/${ALL_ITEMS.length}`;
          });
          grid.appendChild(opt);
        });
        q.appendChild(grid);
        body.appendChild(q);
      });
      wrap.appendChild(card);
    });

    // submit
    const submitBar = el("div", { class: "sticky bottom-4 z-30 bg-white border border-border rounded-md p-4 flex items-center justify-between shadow-sm" },
      el("div", { class: "text-sm" },
        el("span", { class: "font-mono text-primary", id: "filled-count" }, `0/${ALL_ITEMS.length}`),
        el("span", { class: "text-muted-foreground ml-2" }, "pertanyaan terisi")),
      el("button", { class: "btn btn-primary", on: { click: submit } }, "Kirim Respons")
    );
    wrap.appendChild(submitBar);

    async function submit() {
      const missing = ALL_ITEMS.filter((it) => !responses[it]);
      if (missing.length) { toast(`Masih ${missing.length} pertanyaan belum diisi`, "error"); return; }
      const payload = { ...profile, usia: profile.usia ? parseInt(profile.usia) : null, responses };
      try {
        await apiFetch("/questionnaire", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        toast("Terima kasih! Respons tersimpan", "success");
        root.innerHTML = "";
        root.appendChild(el("div", { class: "text-center py-20 max-w-2xl mx-auto" },
          el("div", { class: "text-secondary font-display text-5xl" }, "✓"),
          el("h1", { class: "font-display text-3xl mt-4" }, "Terima kasih atas partisipasi Anda"),
          el("p", { class: "text-muted-foreground mt-2" }, "Respons Anda telah tersimpan untuk estimasi model SEM."),
          el("button", { class: "btn btn-primary mt-6", on: { click: () => router() } }, "Isi Lagi")));
      } catch (e) { toast("Gagal mengirim: " + e.message, "error"); }
    }
  }

  // ----- UPLOAD -----
  function viewUpload(root) {
    let file = null;
    root.appendChild(el("div", { class: "max-w-4xl mx-auto" },
      el("span", { class: "font-mono text-xs uppercase tracking-widest text-primary" }, "Unggah Data Lapangan"),
      el("h1", { class: "font-display text-4xl md:text-5xl mt-2" }, "Unggah Data CSV / Excel"),
      el("p", { class: "text-muted-foreground mt-2 max-w-2xl" },
        "File harus berisi kolom item 1–5: ", el("code", { class: "font-mono text-xs bg-muted px-1.5 py-0.5 rounded" }, ALL_ITEMS.join(", "))),
    ));
    const wrap = el("div", { class: "max-w-4xl mx-auto space-y-6 mt-8" });
    root.appendChild(wrap);

    const card = el("div", { class: "card" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Pilih File")),
      el("div", { class: "card-body" })
    );
    const body = card.querySelector(".card-body");

    const dz = el("label", { class: "dropzone block", for: "file-input" },
      el("div", { class: "font-display text-lg" }, "Klik untuk memilih file CSV atau Excel"),
      el("div", { class: "text-sm text-muted-foreground mt-1" }, ".csv, .xlsx, .xls — maks 5 MB"));
    const input = el("input", { id: "file-input", type: "file", class: "hidden", accept: ".csv,.xlsx,.xls" });
    input.addEventListener("change", (e) => {
      file = e.target.files?.[0] || null;
      dz.querySelector(".font-display").textContent = file ? file.name : "Klik untuk memilih file CSV atau Excel";
    });
    body.appendChild(dz);
    body.appendChild(input);

    const buttons = el("div", { class: "flex flex-wrap gap-3 mt-6" },
      el("button", { class: "btn btn-primary", on: { click: upload } }, "Unggah Data"),
      el("a", { class: "btn btn-outline", href: API + "/sample-csv", download: "" }, "Unduh Template Contoh"));
    body.appendChild(buttons);
    wrap.appendChild(card);

    const resultMount = el("div", {});
    wrap.appendChild(resultMount);

    async function upload() {
      if (!file) { toast("Pilih file terlebih dulu", "error"); return; }
      const fd = new FormData(); fd.append("file", file);
      try {
        const r = await apiFetch("/upload", { method: "POST", body: fd });
        toast(`${r.inserted} responden berhasil disimpan`, "success");
        resultMount.innerHTML = "";
        resultMount.appendChild(el("div", { class: "card" },
          el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Hasil Unggah")),
          el("div", { class: "card-body font-mono text-sm space-y-1" },
            row("Baris di file", r.total_rows),
            row("Berhasil disimpan", r.inserted),
            row("Dilewati", r.total_rows - r.inserted))));
      } catch (e) { toast("Gagal: " + e.message, "error"); }
    }
    function row(l, v) {
      return el("div", { class: "flex justify-between border-b border-border/40 py-1" },
        el("span", { class: "text-muted-foreground" }, l),
        el("span", { class: "text-primary" }, String(v)));
    }
  }

  // ----- ANALYSIS -----
  async function viewAnalysis(root) {
    let result = null;
    let activeTab = "diagram";

    root.appendChild(el("div", { class: "flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6" },
      el("div", {},
        el("span", { class: "font-mono text-xs uppercase tracking-widest text-primary" }, "Estimasi PLS-SEM"),
        el("h1", { class: "font-display text-4xl md:text-5xl mt-2" }, "Hasil Analisis"),
        el("p", { class: "text-muted-foreground mt-2 max-w-2xl" }, "Estimasi PLS-SEM pada seluruh data responden tersimpan.")),
      el("div", { class: "flex flex-wrap gap-2" },
        el("button", { class: "btn btn-primary", id: "btn-run-analysis", on: { click: run } }, "Jalankan Estimasi"),
        el("a", { class: "btn btn-outline", id: "btn-pdf", href: "#", style: "display:none" }, "Ekspor Laporan PDF"))
    ));

    const mount = el("div", { id: "analysis-mount" });
    root.appendChild(mount);

    try {
      const latest = await apiFetch("/latest-analysis");
      if (latest.available) { result = latest.result; render(); }
      else renderEmpty();
    } catch (e) { renderEmpty(); }

    function renderEmpty() {
      mount.innerHTML = "";
      mount.appendChild(el("div", { class: "card" }, el("div", { class: "card-body text-center text-muted-foreground py-16" },
        'Belum ada hasil analisis. Klik "Jalankan Estimasi". Minimal 10 responden diperlukan.')));
    }

    async function run() {
      const btn = $("#btn-run-analysis"); btn.disabled = true; btn.textContent = "Menghitung...";
      try {
        result = await apiFetch("/analyze", { method: "POST" });
        toast(`Analisis berhasil pada ${result.sample_size} responden`, "success");
        render();
      } catch (e) { toast("Gagal: " + e.message, "error"); }
      finally { btn.disabled = false; btn.textContent = "Jalankan Estimasi"; }
    }

    function render() {
      $("#btn-pdf").style.display = "inline-flex";
      $("#btn-pdf").href = API + "/report";
      mount.innerHTML = "";

      // fit cards
      const fi = result.fit_indices;
      const fitWrap = el("div", { class: "grid grid-cols-2 md:grid-cols-5 gap-4" });
      const fits = [
        ["N Observasi", result.sample_size || fi.n_observations, null],
        ["SRMR", fi.srmr.toFixed(4), fi.srmr < 0.08],
        ["NFI", fi.nfi.toFixed(4), fi.nfi > 0.9],
        ["R² Intensi", result.structural_model.INT.r2.toFixed(3), null],
        ["R² Resiliensi", result.structural_model.CR.r2.toFixed(3), null],
      ];
      fits.forEach(([l, v, ok]) => {
        fitWrap.appendChild(el("div", { class: "rounded-md border border-border bg-white p-4 node-card" },
          el("div", { class: "text-xs uppercase tracking-wider text-muted-foreground" }, l),
          el("div", { class: "font-display font-mono text-3xl mt-1" }, String(v)),
          ok !== null ? el("div", { class: `text-[10px] mt-1 ${ok ? 'text-secondary' : 'text-accent'}` }, ok ? "✓ Memenuhi" : "Periksa") : null));
      });
      mount.appendChild(fitWrap);
      mount.appendChild(el("p", { class: "text-xs text-muted-foreground mt-2" }, fi.note));

      // Tabs
      const tabsBar = el("div", { class: "tabs mt-6" });
      const tabs = [
        ["diagram", "Diagram & Struktural"], ["indirect", "Efek Tidak Langsung"],
        ["measurement", "Pengukuran"], ["htmt", "HTMT"], ["mga", "MGA"]
      ];
      tabs.forEach(([k, l]) => {
        const t = el("div", { class: "tab" + (activeTab === k ? " active" : ""), on: { click: () => { activeTab = k; render(); } } }, l);
        tabsBar.appendChild(t);
      });
      mount.appendChild(tabsBar);

      const tabBody = el("div", { class: "mt-6 space-y-6" });
      mount.appendChild(tabBody);

      if (activeTab === "diagram") renderDiagramTab(tabBody);
      else if (activeTab === "indirect") renderIndirectTab(tabBody);
      else if (activeTab === "measurement") renderMeasurementTab(tabBody);
      else if (activeTab === "htmt") renderHtmtTab(tabBody);
      else if (activeTab === "mga") renderMgaTab(tabBody);
    }

    function renderDiagramTab(body) {
      // Diagram
      const coefficients = {}, significance = {};
      Object.entries(result.structural_model).forEach(([t, info]) => {
        coefficients[t] = {}; significance[t] = {};
        info.predictors.forEach((p) => {
          coefficients[t][p] = info.coefficients[p];
          significance[t][p] = info.inference?.[p]?.significant ?? true;
        });
      });
      const diagCard = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Diagram Jalur Terestimasi")),
        el("div", { class: "card-body" })
      );
      diagCard.querySelector(".card-body").appendChild(buildDiagramSVG({}, coefficients, significance));
      diagCard.querySelector(".card-body").appendChild(el("p", { class: "text-xs text-muted-foreground mt-3" }, "Garis putus-putus hijau = tidak signifikan."));
      body.appendChild(diagCard);

      // Structural table
      const sCard = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Model Struktural (Path Coefficients)")),
        el("div", { class: "card-body overflow-x-auto" })
      );
      const tbl = el("table", { class: "data font-mono" },
        el("thead", {}, el("tr", {}, ...["Jalur", "β", "SE", "t", "p", "CI 95%", "Sig."].map((h) => el("th", {}, h)))),
        el("tbody", {}));
      const tbody = tbl.querySelector("tbody");
      Object.entries(result.structural_model).forEach(([target, info]) => {
        info.predictors.forEach((p) => {
          const inf = info.inference?.[p] || {};
          const sig = inf.significant
            ? el("span", { class: "badge badge-secondary" }, "Signifikan")
            : el("span", { class: "badge badge-outline" }, "n.s.");
          tbody.appendChild(el("tr", {},
            el("td", {}, `${p} → ${target}`),
            el("td", {}, fmt(info.coefficients[p], 4)),
            el("td", {}, fmt(inf.se, 4)),
            el("td", {}, fmt(inf.t, 3)),
            el("td", {}, fmt(inf.p, 4)),
            el("td", {}, `[${fmt(inf.ci_low, 3)}, ${fmt(inf.ci_high, 3)}]`),
            el("td", {}, sig)));
        });
      });
      sCard.querySelector(".card-body").appendChild(tbl);
      body.appendChild(sCard);
    }

    function renderIndirectTab(body) {
      const card = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Efek Tidak Langsung (Sobel + Bootstrap CI)")),
        el("div", { class: "card-body overflow-x-auto" }));
      const tbl = el("table", { class: "data font-mono" },
        el("thead", {}, el("tr", {}, ...["Jalur Mediasi", "Estimasi", "Sobel z", "Sobel p", "Boot SE", "Boot CI 95%", "Sig."].map((h) => el("th", {}, h)))),
        el("tbody", {}));
      const tbody = tbl.querySelector("tbody");
      (result.indirect_effects || []).forEach((ie) => {
        const sob = ie.sobel || {}; const boo = ie.bootstrap || {};
        const sig = ie.significant ? el("span", { class: "badge badge-secondary" }, "Sig.") : el("span", { class: "badge badge-outline" }, "n.s.");
        tbody.appendChild(el("tr", {},
          el("td", {}, ie.label),
          el("td", {}, fmt(ie.estimate, 4)),
          el("td", {}, sob.z ?? "—"),
          el("td", {}, sob.p ?? "—"),
          el("td", {}, boo.se ?? "—"),
          el("td", {}, boo.ci_low !== undefined ? `[${boo.ci_low}, ${boo.ci_high}]` : "—"),
          el("td", {}, sig)));
      });
      card.querySelector(".card-body").appendChild(tbl);
      body.appendChild(card);

      const tCard = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Total Effects (Direct + Indirect)")),
        el("div", { class: "card-body overflow-x-auto" }));
      const tbl2 = el("table", { class: "data font-mono" },
        el("thead", {}, el("tr", {}, ...["Dari", "Ke", "Direct", "Indirect", "Total"].map((h) => el("th", {}, h)))),
        el("tbody", {}));
      const tb2 = tbl2.querySelector("tbody");
      (result.total_effects || []).forEach((t) => {
        tb2.appendChild(el("tr", {},
          el("td", {}, t.from), el("td", {}, t.to),
          el("td", {}, fmt(t.direct, 4)),
          el("td", {}, fmt(t.indirect, 4)),
          el("td", { class: "text-primary" }, fmt(t.total, 4))));
      });
      tCard.querySelector(".card-body").appendChild(tbl2);
      body.appendChild(tCard);
    }

    function renderMeasurementTab(body) {
      const card = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Model Pengukuran (Reliabilitas & Validitas)")),
        el("div", { class: "card-body overflow-x-auto" }));
      const tbl = el("table", { class: "data font-mono" },
        el("thead", {}, el("tr", {}, ...["Konstruk", "Item", "Loading", "α Cronbach", "CR", "AVE"].map((h) => el("th", {}, h)))),
        el("tbody", {}));
      const tbody = tbl.querySelector("tbody");
      Object.entries(result.measurement_model).forEach(([c, m]) => {
        const items = CONSTRUCTS[c];
        items.forEach((it, idx) => {
          const tr = el("tr", {});
          if (idx === 0) tr.appendChild(el("td", { rowspan: items.length }, el("div", { class: "font-medium" }, LABELS[c]), el("div", { class: "text-xs text-muted-foreground" }, c)));
          tr.appendChild(el("td", {}, it));
          tr.appendChild(el("td", {}, fmt(m.loadings[it], 3)));
          if (idx === 0) {
            tr.appendChild(el("td", { rowspan: items.length }, fmt(m.cronbach_alpha, 3)));
            tr.appendChild(el("td", { rowspan: items.length }, fmt(m.composite_reliability, 3)));
            tr.appendChild(el("td", { rowspan: items.length }, fmt(m.ave, 3)));
          }
          tbody.appendChild(tr);
        });
      });
      card.querySelector(".card-body").appendChild(tbl);
      card.querySelector(".card-body").appendChild(el("p", { class: "text-xs text-muted-foreground mt-3" }, "Ambang: Loading ≥ 0.70 · α & CR ≥ 0.70 · AVE ≥ 0.50."));
      body.appendChild(card);
    }

    function renderHtmtTab(body) {
      const card = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "HTMT — Heterotrait-Monotrait Ratio")),
        el("div", { class: "card-body overflow-x-auto" }));
      const cs = Object.keys(result.htmt);
      const tbl = el("table", { class: "data font-mono" },
        el("thead", {}, el("tr", {}, el("th", {}, ""), ...cs.map((c) => el("th", {}, c)))),
        el("tbody", {}));
      const tbody = tbl.querySelector("tbody");
      cs.forEach((c1) => {
        const tr = el("tr", {});
        tr.appendChild(el("td", { class: "font-medium" }, c1));
        cs.forEach((c2) => {
          const v = result.htmt[c1][c2];
          const cls = c1 === c2 ? "text-muted-foreground" : (v > 0.85 ? "text-accent" : "");
          tr.appendChild(el("td", { class: cls }, fmt(v, 3)));
        });
        tbody.appendChild(tr);
      });
      card.querySelector(".card-body").appendChild(tbl);
      card.querySelector(".card-body").appendChild(el("p", { class: "text-xs text-muted-foreground mt-3" }, "Validitas diskriminan tercapai jika seluruh nilai off-diagonal < 0.85."));
      body.appendChild(card);
    }

    function renderMgaTab(body) {
      let mga = null, field = "jenis_bencana";
      const card = el("div", { class: "card" },
        el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Multi-Group Analysis")),
        el("div", { class: "card-body" }));
      const cb = card.querySelector(".card-body");

      const controls = el("div", { class: "flex flex-wrap gap-3 items-end mb-6" },
        el("div", {},
          el("div", { class: "text-xs text-muted-foreground mb-1" }, "Variabel Kelompok"),
          (() => {
            const s = el("select", { class: "select w-56" },
              ...["lokasi", "jenis_bencana", "jenis_kelamin", "pendidikan"].map((f) => el("option", { value: f }, f)));
            s.value = field;
            s.addEventListener("change", (e) => { field = e.target.value; });
            return s;
          })()),
        el("button", { class: "btn btn-primary", on: { click: runMga } }, "Jalankan MGA")
      );
      cb.appendChild(controls);

      const resultMount = el("div", {});
      cb.appendChild(resultMount);
      body.appendChild(card);

      async function runMga() {
        try {
          mga = await apiFetch("/analyze-mga?field=" + field, { method: "POST" });
          renderMga();
        } catch (e) { toast("Gagal: " + e.message, "error"); }
      }
      function renderMga() {
        resultMount.innerHTML = "";
        const badges = el("div", { class: "flex flex-wrap gap-2 mb-4" },
          el("span", { class: "badge badge-default" }, "Variabel: " + mga.field),
          el("span", { class: "badge badge-secondary" }, `${mga.groups.length} kelompok valid`));
        resultMount.appendChild(badges);
        if (mga.groups.length === 0) {
          resultMount.appendChild(el("p", { class: "text-sm text-accent" }, "Tidak ada kelompok dengan ≥ 10 responden."));
          return;
        }
        // comparison
        const ck = Object.keys(mga.comparison || {});
        if (ck.length) {
          const tbl = el("table", { class: "data font-mono" },
            el("thead", {}, el("tr", {}, el("th", {}, "Jalur"), ...mga.groups.map((g) => el("th", {}, g)), el("th", {}, "Δ max−min"))),
            el("tbody", {}));
          const tb = tbl.querySelector("tbody");
          ck.forEach((p) => {
            const vals = mga.comparison[p];
            const arr = Object.values(vals);
            const delta = (Math.max(...arr) - Math.min(...arr)).toFixed(3);
            const tr = el("tr", {});
            tr.appendChild(el("td", {}, p));
            mga.groups.forEach((g) => tr.appendChild(el("td", {}, fmt(vals[g], 3))));
            tr.appendChild(el("td", { class: "text-primary" }, delta));
            tb.appendChild(tr);
          });
          resultMount.appendChild(el("h4", { class: "font-display text-lg mb-3" }, "Perbandingan β Antar Kelompok"));
          resultMount.appendChild(tbl);
        }
      }
    }
  }

  // ----- RESPONDENTS -----
  async function viewRespondents(root) {
    let data = []; let q = "";

    const header = el("div", { class: "flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6" },
      el("div", {},
        el("span", { class: "font-mono text-xs uppercase tracking-widest text-primary" }, "Database Responden"),
        el("h1", { class: "font-display text-4xl md:text-5xl mt-2" }, "Data Lapangan"),
        el("p", { class: "text-muted-foreground mt-2", id: "resp-count" }, "Memuat...")),
      el("div", { class: "flex flex-wrap gap-2" },
        el("button", { class: "btn btn-outline btn-sm", on: { click: load } }, "Muat Ulang"),
        el("a", { class: "btn btn-outline btn-sm", href: API + "/export", download: "" }, "Ekspor CSV"),
        el("button", { class: "btn btn-danger btn-sm", on: { click: clearAll } }, "Hapus Semua"))
    );
    root.appendChild(header);

    const card = el("div", { class: "card" },
      el("div", { class: "card-header" }, el("h3", { class: "card-title" }, "Tabel Responden")),
      el("div", { class: "card-body" },
        el("input", { class: "input mb-4 max-w-md", placeholder: "Cari nama, lokasi, jenis bencana...", on: { input: (e) => { q = e.target.value; renderTable(); } } }),
        el("div", { class: "overflow-x-auto", id: "table-mount" }))
    );
    root.appendChild(card);

    await load();

    async function load() {
      try {
        const r = await apiFetch("/questionnaire");
        data = r.respondents || [];
        $("#resp-count").textContent = `${data.length} responden tersimpan · realtime`;
        renderTable();
      } catch (e) { toast("Gagal memuat", "error"); }
    }
    function renderTable() {
      const mount = $("#table-mount"); mount.innerHTML = "";
      const filtered = data.filter((d) => {
        if (!q) return true;
        const s = q.toLowerCase();
        return ["nama", "lokasi", "jenis_bencana", "pendidikan", "jenis_kelamin"].some((k) => (d[k] || "").toString().toLowerCase().includes(s));
      });
      const tbl = el("table", { class: "data" },
        el("thead", {}, el("tr", {}, ...["Nama", "Usia", "JK", "Lokasi", "Pendidikan", "Jenis Bencana", "Rata² Item", "Tanggal", ""].map((h) => el("th", {}, h)))),
        el("tbody", {}));
      const tb = tbl.querySelector("tbody");
      if (!filtered.length) tb.appendChild(el("tr", {}, el("td", { colspan: 9, class: "text-center py-8 text-muted-foreground" }, "Belum ada data")));
      filtered.forEach((d) => {
        const vals = ALL_ITEMS.map((it) => d.responses?.[it]).filter((v) => typeof v === "number");
        const mean = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : "—";
        tb.appendChild(el("tr", {},
          el("td", {}, d.nama || "—"),
          el("td", {}, d.usia ?? "—"),
          el("td", {}, d.jenis_kelamin || "—"),
          el("td", {}, d.lokasi || "—"),
          el("td", {}, d.pendidikan || "—"),
          el("td", {}, d.jenis_bencana || "—"),
          el("td", { class: "font-mono" }, mean),
          el("td", { class: "font-mono text-xs" }, (d.created_at || "").toString().slice(0, 16).replace("T", " ")),
          el("td", {}, el("button", { class: "btn btn-ghost btn-sm", on: { click: () => remove(d.id) } }, "Hapus"))));
      });
      mount.appendChild(tbl);
    }
    async function remove(id) {
      try { await apiFetch("/questionnaire/" + id, { method: "DELETE" }); data = data.filter((d) => d.id !== id); renderTable(); toast("Dihapus", "success"); }
      catch (e) { toast("Gagal", "error"); }
    }
    async function clearAll() {
      if (!confirm("Hapus semua data responden? Tindakan ini tidak dapat dibatalkan.")) return;
      try { const r = await apiFetch("/questionnaire", { method: "DELETE" }); data = []; renderTable(); toast(`${r.deleted_count} dihapus`, "success"); }
      catch (e) { toast("Gagal", "error"); }
    }
  }

  // ----- METHODOLOGY -----
  function viewMethodology(root) {
    const wrap = el("article", { class: "max-w-3xl mx-auto" });
    root.appendChild(wrap);
    wrap.innerHTML = `
      <span class="font-mono text-xs uppercase tracking-widest text-primary">Metodologi</span>
      <h1 class="font-display text-4xl md:text-5xl mt-2 mb-2">ADAPT-GRIS System</h1>
      <p class="text-lg text-muted-foreground italic">Adaptive Ecosystem &amp; Group Resilience Simulation — Pemodelan SEM Theory of Planned Behavior terhadap Disaster Community Resilience</p>

      <div class="mt-6 rounded-md border border-border bg-white p-5">
        <div class="font-mono text-[10px] uppercase tracking-widest text-primary mb-2">Tim Peneliti</div>
        <ol class="list-decimal pl-5 space-y-1 text-sm">
          <li>Feryl Ilyasa</li>
          <li>Prof. Dr. Henita Rahmayanti, M.Si.</li>
          <li>Prof. Dr. Ir. Bagus Sumargo, M.Si.</li>
        </ol>
      </div>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">1. Latar Belakang</h2>
        <p>Penelitian ini mengembangkan model perilaku kesiapsiagaan bencana berbasis Theory of Planned Behavior (Ajzen, 1991) dengan outcome Disaster Community Resilience menggunakan Partial Least Squares Structural Equation Modeling (PLS-SEM).</p>
      </section>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">2. Konstruk &amp; Indikator</h2>
        <ul class="list-disc pl-5 space-y-1">
          <li><b>Sikap (ATT)</b> — 3 item</li><li><b>Norma Subjektif (SN)</b> — 3 item</li>
          <li><b>Kontrol Perilaku (PBC)</b> — 3 item</li><li><b>Intensi (INT)</b> — 3 item</li>
          <li><b>Perilaku (BEH)</b> — 3 item</li><li><b>Resiliensi Komunitas (CR)</b> — 4 item</li>
        </ul></section>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">3. Model Struktural</h2>
        <ul class="font-mono text-sm list-disc pl-5"><li>H1: ATT → INT</li><li>H2: SN → INT</li><li>H3: PBC → INT</li><li>H4: INT → BEH</li><li>H5: PBC → BEH</li><li>H6: BEH → CR</li></ul></section>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">4. Estimasi PLS-SEM</h2>
        <p>Skor komposit konstruk dihitung sebagai rata-rata item (mode A, reflective). Skor distandardisasi (z-score) dan koefisien jalur diestimasi via OLS per persamaan endogen. Inferensi statistik (SE, t, p-value, CI 95%) diperoleh melalui bootstrap resampling (B=500).</p></section>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">5. Estimasi CB-SEM (Covariance-Based SEM)</h2>
        <p>Sebagai pelengkap pendekatan varians-based (PLS), penelitian ini juga merujuk pada <b>Covariance-Based SEM (CB-SEM)</b> yang dipopulerkan oleh Jöreskog &amp; Sörbom (LISREL). CB-SEM bertujuan meminimalkan selisih antara matriks kovarians observasi (S) dan matriks kovarians yang diimplikasikan model (Σ(θ)) menggunakan estimator <em>Maximum Likelihood</em>:</p>
        <div class="font-mono text-sm bg-muted/50 border border-border rounded-md p-4 my-3">F<sub>ML</sub>(θ) = log|Σ(θ)| + tr(S · Σ(θ)<sup>−1</sup>) − log|S| − p</div>
        <p><b>Perbandingan PLS-SEM vs CB-SEM:</b></p>
        <div class="overflow-x-auto my-4"><table class="data text-sm border border-border">
          <thead><tr><th>Aspek</th><th>PLS-SEM</th><th>CB-SEM</th></tr></thead>
          <tbody>
            <tr><td><b>Tujuan</b></td><td>Prediksi &amp; eksplorasi</td><td>Konfirmasi teori</td></tr>
            <tr><td><b>Distribusi</b></td><td>Non-parametrik</td><td>Multivariate normality</td></tr>
            <tr><td><b>Sampel</b></td><td>n kecil (≥ 10× konstruk)</td><td>n besar (≥ 200)</td></tr>
            <tr><td><b>Estimator</b></td><td>Iterative (mode A/B)</td><td>ML, GLS, WLS</td></tr>
            <tr><td><b>Fit indices</b></td><td>SRMR, NFI, R², Q²</td><td>χ², CFI, TLI, RMSEA, SRMR</td></tr>
            <tr><td><b>Software</b></td><td>SmartPLS, ADAPT-GRIS</td><td>AMOS, LISREL, Mplus, lavaan</td></tr>
          </tbody></table></div>
        <p>Pada disertasi ini, PLS-SEM dipilih karena model kompleks dengan jalur mediasi, data lapangan tidak normal sempurna, dan tujuan prediktif.</p></section>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">6. Penilaian Model</h2>
        <ul class="list-disc pl-5 space-y-1">
          <li><b>Pengukuran:</b> loading ≥ 0.70, α &amp; CR ≥ 0.70, AVE ≥ 0.50, HTMT &lt; 0.85.</li>
          <li><b>Struktural:</b> R², β, p-value bootstrap, indirect effects (Sobel + bootstrap CI), total effects.</li>
          <li><b>Fit:</b> SRMR &lt; 0.08, NFI &gt; 0.90.</li>
          <li><b>MGA:</b> perbandingan koefisien jalur antar kelompok.</li>
        </ul></section>

      <section class="mt-8"><h2 class="font-display text-2xl mb-3">Referensi</h2>
        <ul class="text-sm list-disc pl-5 space-y-1">
          <li>Ajzen, I. (1991). The theory of planned behavior. <i>OBHDP</i>, 50(2), 179–211.</li>
          <li>Hair, J. F., et al. (2017). <i>A Primer on PLS-SEM</i>. Sage.</li>
          <li>Jöreskog, K. G., &amp; Sörbom, D. (1996). <i>LISREL 8</i>. SSI.</li>
          <li>Norris, F. H., et al. (2008). Community resilience. <i>AJCP</i>, 41, 127–150.</li>
          <li>Henseler, J., et al. (2015). HTMT criterion. <i>JAMS</i>, 43(1), 115–135.</li>
        </ul></section>
    `;
  }

  // INIT
  document.getElementById("year").textContent = new Date().getFullYear();
  if (!window.location.hash) window.location.hash = "#/";
  router();
})();
