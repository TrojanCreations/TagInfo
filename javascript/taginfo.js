(function () {
  "use strict";

  // DECLARACIÓN DE VALORES MÁXIMOS - LIMITE DE CARACTERES
  const TAG_MAX = 200;
  const DESC_MAX = 2000;
  const CAT_MAX = 40;
  const ICON_MAX = 96; // LAS IMÁGENES CARGADAS SE REDUCEN A 96PX
  const NONE = "__none__"; // SE APLICA "SIN CATEGORIA" A ESOS TAGS SUELTOS
  const NEW = "__new__"; // OPCION "NUEVA CATEGORIA" EN EL SELECTOR
  const COUNTDOWN = 10; // BLOQUEO DEL BOTON DE RESET EN SEGUNDOS
  const NOTE_MS = 1500; // DURACION DEL AVISO "APLICADO" EN MILISEGUNDOS
  const W_MIN = 1; // FUERZA DEL TAG. ESTE ES EL VALOR MÍNIMO EQUIVALENTE A 0.1
  const W_MAX = 20; // ESTE ES EL MÁXIMO EQUIVALENTE A 2.0
  const W_DEF = 10; // VALOR POR DEFECTO EQUIVALENTE A 1

  // SELECTOR DE IDIOMAS. LOS IDIOMAS ESTAN EN EL ARCHIVO taginfo_i18n.js
  const LANGS = [
    { code: "en", name: "English" },
    { code: "es", name: "Español" },
    { code: "fr", name: "Français" },
    { code: "de", name: "Deutsch" },
    { code: "ru", name: "Русский" },
    { code: "zh", name: "中文" },
  ];

  // SELECTOR DE EMOJIS (IMAGEN) SI NO SE CARGA UNA IMAGEN POR EL USUARIO
  const EMOJIS = [
    "🙂", "👀", "👄", "👂", "💇", "👑", "💪", "🖐️", "🧍", "👕", "🩳", "🦵",
    "🦶", "👗", "🧥", "👠", "🎩", "🏠", "🌳", "🏖️", "🌆", "🏰", "🌌", "📦",
    "⚔️", "🎸", "📱", "🍎", "🐱", "⭐", "❤️", "🔥", "💧", "🌸", "🎨", "🚗",
  ];

  // ESTADO GLOBAL DEL IDIOMA
  let SETTINGS = { show_weights: true, language: "en", language_chosen: false };
  let META = { version: "", github: "" };
  let LANG = "en";

  const dict = () => window.TagInfoI18N || {};

  function applySettings(s) {
    SETTINGS = Object.assign({}, SETTINGS, s || {});
    LANG = dict()[SETTINGS.language] ? SETTINGS.language : "en";
    updateToolTitles();
  }

  function t(key, params) {
    const d = dict();
    let s = (d[LANG] && d[LANG][key]) || (d.en && d.en[key]) || key;
    if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? params[k] : m));
    return s;
  }

  const tEn = (key) => (dict().en && dict().en[key]) || key;

  // UTILIDADES
  const app = () => (typeof gradioApp === "function" ? gradioApp() : document);

  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (k === "class") el.className = v;
        else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
      }
    }
    for (const c of children.flat()) {
      if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  // APLICA NEGRITA AL TEXTO
  function fmtName(tpl, name) {
    const out = [];
    tpl.split("{name}").forEach((part, i) => {
      if (i) out.push(h("strong", null, name));
      out.push(part);
    });
    return out;
  }

  function endpoint(path) {
    const base = window.location.pathname.replace(/\/+$/, "");
    return base + "/taginfo" + path;
  }

  async function api(method, path, body) {
    const res = await fetch(endpoint(path), {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
    }
    if (!res.ok) {
      const d = data && data.detail;
      let msg;
      if (d && typeof d === "object" && !Array.isArray(d) && d.code) msg = t("err_" + d.code, d.params);
      else if (typeof d === "string") msg = d;
      else msg = t("err_generic", { status: res.status });
      throw new Error(msg);
    }
    return data;
  }

  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  const cmpTags = (a, b) => a.tag.localeCompare(b.tag, undefined, { sensitivity: "base", numeric: true });
  const catOf = (cats, id) => cats.find((c) => c.id === id) || null;
  // Nombre que se muestra de una categoría. Las 8 por defecto se traducen al idioma activo,
  // salvo que el usuario las haya renombrado (si el nombre guardado no es el de fábrica en ningún idioma).
  const catLabel = (c) => {
    if (!c) return "";
    const key = "cat_" + c.id;
    const all = window.TagInfoI18N || {};
    const isDefaultName = Object.keys(all).some((l) => all[l] && all[l][key] === c.name);
    return isDefaultName ? t(key) : c.name;
  };
  const catName = (cats, id) => {
    const c = catOf(cats, id);
    return c ? catLabel(c) : t("noCategory");
  };

  function field(label, input) {
    return h("label", { class: "ti-field" }, h("span", { class: "ti-label" }, label), input);
  }

  // AVISOS Y NOTIFICACIONES
  let toastBox = null;
  function toast(msg, isError) {
    if (!toastBox || !toastBox.isConnected) {
      toastBox = h("div", { class: "ti-toasts" });
      document.body.append(toastBox);
    }
    const el = h("div", { class: "ti-toast" + (isError ? " ti-toast-error" : "") }, msg);
    toastBox.append(el);
    setTimeout(() => el.classList.add("ti-toast-hide"), 2200);
    setTimeout(() => el.remove(), 2700);
  }

  // AVISO FLOTANTE VERDE DE "APLICADO", CON SU DURACIÓN. ESTO APARECE AL PULSAR EN UN TAG Y AGREGARLO AL PROMPT
  let mouseX = 0;
  let mouseY = 0;
  let note = null;
  let noteTimers = [];

  function placeNote() {
    if (!note) return;
    const r = note.getBoundingClientRect();
    const left = Math.min(mouseX + 18, window.innerWidth - r.width - 8);
    const top = Math.max(8, Math.min(mouseY - r.height / 2, window.innerHeight - r.height - 8));
    note.style.left = left + "px";
    note.style.top = top + "px";
  }

  const trackMouse = (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    placeNote();
  };
  document.addEventListener("mousemove", trackMouse, { passive: true, capture: true });
  document.addEventListener("mousedown", trackMouse, { passive: true, capture: true });

  function cursorNote(msg) {
    noteTimers.forEach(clearTimeout);
    if (note) note.remove();
    const mine = h("div", { class: "ti-note", role: "status" }, msg);
    note = mine;
    document.body.append(mine);
    placeNote();
    noteTimers = [
      setTimeout(() => mine.classList.add("ti-note-hide"), NOTE_MS),
      setTimeout(() => {
        mine.remove();
        if (note === mine) note = null;
      }, NOTE_MS + 450),
    ];
  }

  // ICONOS Y BANDERAS DEL SELECTOR DE IDIOMAS
  function iconEl(icon, cls) {
    const span = h("span", { class: "ti-icon" + (cls ? " " + cls : ""), "aria-hidden": "true" });
    if (icon && (icon.type === "image" || icon.type === "builtin")) {
      const img = h("img", { alt: "", draggable: "false" });
      // "builtin": icono incluido en la extensión (assets/icons/<id>.png); "image": data URL subido por el usuario.
      img.src = icon.type === "builtin" ? endpoint("/icons/" + encodeURIComponent(icon.value) + ".png") : icon.value;
      span.append(img);
    } else {
      span.textContent = icon && icon.value ? icon.value : "🏷️";
    }
    return span;
  }

  function star(cx, cy, R, rot) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? R : R * 0.382;
      const a = ((rot - 90 + i * 36) * Math.PI) / 180;
      pts.push((cx + r * Math.cos(a)).toFixed(2) + "," + (cy + r * Math.sin(a)).toFixed(2));
    }
    return '<polygon points="' + pts.join(" ") + '"/>';
  }

  function chinaFlag() {
    const big = [5, 5];
    let stars = star(big[0], big[1], 3, 0);
    for (const [cx, cy] of [[10, 2], [12, 4], [12, 7], [10, 9]]) {
      const rot = (Math.atan2(big[1] - cy, big[0] - cx) * 180) / Math.PI + 90;
      stars += star(cx, cy, 1, rot);
    }
    return '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#de2910"/><g fill="#ffde00">' + stars + "</g></svg>";
  }

  const FLAGS = {
    en:
      '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice"><clipPath id="ti-uk-clip"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>' +
      '<rect width="60" height="30" fill="#00247d"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>' +
      '<path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#ti-uk-clip)" stroke="#cf142b" stroke-width="4"/>' +
      '<path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#cf142b" stroke-width="6"/></svg>',
    es: '<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice"><rect width="3" height="2" fill="#aa151b"/><rect y="0.5" width="3" height="1" fill="#f1bf00"/></svg>',
    fr: '<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice"><rect width="1" height="2" fill="#0055a4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ef4135"/></svg>',
    de: '<svg viewBox="0 0 5 3" preserveAspectRatio="xMidYMid slice"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>',
    ru: '<svg viewBox="0 0 9 6" preserveAspectRatio="xMidYMid slice"><rect width="9" height="2" fill="#fff"/><rect y="2" width="9" height="2" fill="#0039a6"/><rect y="4" width="9" height="2" fill="#d52b1e"/></svg>',
    zh: chinaFlag(),
  };

  function flagEl(code) {
    const span = h("span", { class: "ti-flag", "aria-hidden": "true" });
    span.innerHTML = FLAGS[code] || ""; // cadenas SVG constantes definidas arriba (sin datos del usuario)
    return span;
  }

  const WARN_SVG =
    '<svg viewBox="0 0 64 64"><path d="M32 6 L61 56 H3 Z" fill="#f59e0b" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="29" y="22" width="6" height="19" rx="3" fill="#1f2937"/><circle cx="32" cy="48" r="3.6" fill="#1f2937"/></svg>';

  // MODELS
  const modalStack = [];
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && modalStack.length) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const top = modalStack[modalStack.length - 1];
        if (!top.locked) top.close();
      }
    },
    true
  );

  function modal(title, bodyEls, buttons, onClose, opts) {
    const o = opts || {};
    const overlay = h("div", { class: "ti-overlay" });
    const titleEl = h("h3", { class: "ti-h" }, title);
    const box = h(
      "div",
      { class: "ti-modal" + (o.size ? " ti-modal-" + o.size : ""), role: "dialog", "aria-modal": "true", "aria-label": title },
      titleEl,
      ...bodyEls,
      buttons && buttons.length ? h("div", { class: "ti-actions" }, ...buttons) : null
    );
    const entry = { close, locked: !!o.locked };
    function close() {
      const i = modalStack.indexOf(entry);
      if (i === -1) return;
      modalStack.splice(i, 1);
      overlay.remove();
      if (onClose) onClose();
    }
    overlay.addEventListener("mousedown", (e) => {
      if (e.target === overlay && !entry.locked && modalStack[modalStack.length - 1] === entry) close();
    });
    overlay.append(box);
    document.body.append(overlay);
    modalStack.push(entry);
    return { close, box, titleEl };
  }

  // SELECTOR Y REDUCCION DE IMAGENES PARA LA CONVERSION A ICONO
  function resizeImage(file) {
    return new Promise((resolve, reject) => {
      if (!file.type || !file.type.startsWith("image/")) return reject(new Error(t("notImage")));
      if (file.size > 10 * 1024 * 1024) return reject(new Error(t("imageTooBig")));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const w = img.naturalWidth;
        const hh = img.naturalHeight;
        if (!w || !hh) return reject(new Error(t("imageRead")));
        const scale = Math.min(1, ICON_MAX / Math.max(w, hh)); // SOLO SE APLICA UNA REDUCION, NO AUMENTA DE TAMAÑO
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(hh * scale));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(t("imageRead")));
      };
      img.src = url;
    });
  }

  function iconPicker(initial) {
    let value = null;
    const preview = h("div", { class: "ti-icon-preview" }, h("span", { class: "ti-muted" }, "—"));
    const grid = h("div", { class: "ti-icon-grid" });
    const file = h("input", { type: "file", accept: "image/*", class: "ti-hidden" });
    const upload = h("button", { type: "button", class: "ti-btn" }, t("uploadImage"));
    const hint = h("span", { class: "ti-muted ti-hint" }, t("iconHint"));

    function set(v) {
      value = v;
      preview.replaceChildren(iconEl(v));
      for (const b of grid.children) b.classList.toggle("ti-selected", v.type === "emoji" && b.dataset.e === v.value);
    }

    for (const e of EMOJIS) {
      grid.append(h("button", { type: "button", class: "ti-icon-opt", "data-e": e, title: e, onclick: () => set({ type: "emoji", value: e }) }, e));
    }
    upload.addEventListener("click", () => file.click());
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      try {
        set({ type: "image", value: await resizeImage(f) });
      } catch (e) {
        toast(e.message, true);
      }
      file.value = "";
    });
    if (initial) set(initial);

    const el = h(
      "div",
      { class: "ti-field" },
      h("span", { class: "ti-label" }, t("icon")),
      h("div", { class: "ti-icon-row" }, preview, upload, hint),
      grid,
      file
    );
    return { el, get: () => value };
  }

  // MODAL PARA CREAR O MODIFICAR CATEGORIAS
  // getCats() DEVUELVE LAS CATEGORIAS EXISTENTES PARA INFORMAR DE DUPLICADOS
  function openCategoryModal(getCats, { category, intro, onDone }) {
    const editing = !!category;
    const name = h("input", {
      type: "text",
      class: "ti-input",
      maxlength: CAT_MAX,
      autocomplete: "off",
      spellcheck: "false",
      placeholder: t("catNamePh"),
      value: editing ? catLabel(category) : null,
    });
    const picker = iconPicker(editing ? category.icon : null);
    const err = h("div", { class: "ti-error", role: "alert" });
    const cancel = h("button", { type: "button", class: "ti-btn" }, t("cancel"));
    const save = h("button", { type: "button", class: "ti-btn ti-primary" }, editing ? t("saveChanges") : t("createCategory"));
    const body = [];
    if (intro) body.push(h("p", { class: "ti-modal-text ti-intro" }, intro));
    body.push(field(t("name"), name), picker.el, err);
    const m = modal(editing ? t("editCategory") : t("newCategory"), body, [cancel, save]);

    cancel.addEventListener("click", m.close);
    async function submit() {
      err.textContent = "";
      const n = name.value.trim();
      if (!n) {
        err.textContent = t("enterCatName");
        name.focus();
        return;
      }
      const clash = getCats().some((c) => (!editing || c.id !== category.id) && catLabel(c).toLocaleLowerCase() === n.toLocaleLowerCase());
      if (clash) {
        err.textContent = t("catExists", { name: n });
        name.focus();
        return;
      }
      const icon = picker.get();
      if (!icon) {
        err.textContent = t("pickIcon");
        return;
      }
      save.disabled = true;
      try {
        const cat = editing
          ? await api("PUT", "/categories/" + encodeURIComponent(category.id), { name: n, icon })
          : await api("POST", "/categories", { name: n, icon });
        m.close();
        toast(editing ? t("catSaved") : t("catCreated"));
        if (onDone) await onDone(cat);
      } catch (e) {
        err.textContent = e.message;
        save.disabled = false;
      }
    }
    save.addEventListener("click", submit);
    name.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        submit();
      }
    });
    name.focus();
  }

  // SELECTOR DE CATEGORIA
  function categorySelect(getCats, selected, askNew) {
    const sel = h("select", { class: "ti-input ti-select" });
    let prev = "";

    function fill(value) {
      sel.replaceChildren();
      for (const c of getCats()) sel.append(h("option", { value: c.id }, catLabel(c)));
      sel.append(h("option", { value: "" }, t("noCategory")));
      sel.append(h("option", { value: NEW }, t("newCategoryOpt")));
      const ok = Array.from(sel.options).some((o) => o.value === value);
      sel.value = ok ? value : "";
      prev = sel.value;
    }

    sel.addEventListener("change", () => {
      if (sel.value === NEW) {
        sel.value = prev;
        askNew((cat) => fill(cat.id));
      } else {
        prev = sel.value;
      }
    });

    fill(selected);
    return { el: sel, fill, value: () => sel.value };
  }

  // GESTOR (PESTAÑA)
  function mountManager(root) {
    root.dataset.tiMounted = "1";
    root.replaceChildren(h("div", { class: "ti-empty" }, t("loading")));

    let data = { categories: [], tags: [] };
    let filterCat = "";
    let initialized = false;
    let built = false;
    let builtLang = null;
    let langModalOpen = false;
    const getCats = () => data.categories;

    let createSel = null;
    let inTag = null;
    let inDesc = null;
    let createErr = null;
    let createBtn = null;
    let settingsBtn = null;
    let filterSel = null;
    let countEl = null;
    let listEl = null;

    function askNew(cb) {
      openCategoryModal(getCats, {
        onDone: async (cat) => {
          try {
            await refreshData();
            if (cb) cb(cat);
          } catch (e) {
            toast(e.message, true);
          }
        },
      });
    }

    // CREADOR DE TAGS
    async function create() {
      createErr.textContent = "";
      const tag = inTag.value.trim();
      if (!tag) {
        createErr.textContent = t("enterTag");
        inTag.focus();
        return;
      }
      createBtn.disabled = true;
      try {
        await api("POST", "/tags", { tag, description: inDesc.value.trim(), category: createSel.value() });
        inTag.value = "";
        inDesc.value = "";
        toast(t("tagCreated"));
        await refreshData();
        inTag.focus();
      } catch (e) {
        createErr.textContent = e.message;
      } finally {
        createBtn.disabled = false;
      }
    }

    // MODIFICACION O ELIMINACION DEL TAG
    function openEdit(tg) {
      const eCat = categorySelect(getCats, tg.category, askNew);
      const eTag = h("input", { type: "text", class: "ti-input", maxlength: TAG_MAX, autocomplete: "off", spellcheck: "false", value: tg.tag });
      const eDesc = h("textarea", { class: "ti-input ti-textarea", rows: 5, maxlength: DESC_MAX }, tg.description);
      const err = h("div", { class: "ti-error", role: "alert" });
      const cancel = h("button", { type: "button", class: "ti-btn" }, t("cancel"));
      const save = h("button", { type: "button", class: "ti-btn ti-primary" }, t("saveChanges"));
      const m = modal(t("editTag"), [field(t("category"), eCat.el), field(t("tag"), eTag), field(t("description"), eDesc), err], [cancel, save]);

      cancel.addEventListener("click", m.close);
      save.addEventListener("click", async () => {
        err.textContent = "";
        const tag = eTag.value.trim();
        if (!tag) {
          err.textContent = t("enterTag");
          eTag.focus();
          return;
        }
        save.disabled = true;
        try {
          await api("PUT", "/tags/" + encodeURIComponent(tg.id), { tag, description: eDesc.value.trim(), category: eCat.value() });
          m.close();
          toast(t("saved"));
          await refreshData();
        } catch (e) {
          err.textContent = e.message;
          save.disabled = false;
        }
      });
      eTag.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          eDesc.focus();
        }
      });
      eDesc.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          save.click();
        }
      });
      eTag.focus();
    }

    function confirmDelete(tg) {
      const cancel = h("button", { type: "button", class: "ti-btn" }, t("cancel"));
      const del = h("button", { type: "button", class: "ti-btn ti-danger-solid" }, t("deleteTagBtn"));
      const m = modal(t("deleteTagTitle"), [h("p", { class: "ti-modal-text" }, fmtName(t("deleteTagMsg"), tg.tag))], [cancel, del]);
      cancel.addEventListener("click", m.close);
      del.addEventListener("click", async () => {
        del.disabled = true;
        try {
          await api("DELETE", "/tags/" + encodeURIComponent(tg.id));
          m.close();
          toast(t("tagDeleted"));
          await refreshData();
        } catch (e) {
          toast(e.message, true);
          del.disabled = false;
        }
      });
      cancel.focus();
    }

    // CODIGO DE SEGURIDAD = CONFIRMADOR DE MODIFICACION O ELIMINACION DE TAGS, PARA AQUELLOS QUE NECESITAN PENSARLO 2 VECES ANTES DE METER LA PATA
    function confirmDeleteCategory(c, after) {
      const n = data.tags.filter((tg) => tg.category === c.id).length;
      const cancel = h("button", { type: "button", class: "ti-btn" }, t("cancel"));
      const del = h("button", { type: "button", class: "ti-btn ti-danger-solid" }, t("deleteCategoryBtn"));
      const msg = [fmtName(t("deleteCategoryMsg"), catLabel(c)), " "];
      if (n > 0) msg.push(t("deleteCategoryMove", { n }), " ");
      msg.push(t("irreversible"));
      const m = modal(t("deleteCategoryTitle"), [h("p", { class: "ti-modal-text" }, msg)], [cancel, del]);
      cancel.addEventListener("click", m.close);
      del.addEventListener("click", async () => {
        del.disabled = true;
        try {
          await api("DELETE", "/categories/" + encodeURIComponent(c.id));
          m.close();
          toast(t("catDeleted"));
          await refreshData();
          if (after) after();
        } catch (e) {
          toast(e.message, true);
          del.disabled = false;
        }
      });
      cancel.focus();
    }

    function openCategoryList(kind) {
      const isEdit = kind === "edit";
      const listBox = h("div", { class: "ti-cat-list" });
      function render() {
        listBox.replaceChildren();
        if (!data.categories.length) {
          listBox.append(h("div", { class: "ti-empty" }, t("noCategories")));
          return;
        }
        for (const c of data.categories) {
          const n = data.tags.filter((tg) => tg.category === c.id).length;
          const action = isEdit
            ? h(
                "button",
                {
                  type: "button",
                  class: "ti-btn",
                  onclick: () =>
                    openCategoryModal(getCats, {
                      category: c,
                      onDone: async () => {
                        await refreshData();
                        render();
                      },
                    }),
                },
                t("edit")
              )
            : h("button", { type: "button", class: "ti-btn ti-danger", onclick: () => confirmDeleteCategory(c, render) }, t("remove"));
          listBox.append(
            h("div", { class: "ti-cat-row" }, iconEl(c.icon, "ti-cat-icon"), h("span", { class: "ti-cat-name" }, catLabel(c)), h("span", { class: "ti-muted ti-cat-count" }, t("tagCount", { n })), action)
          );
        }
      }
      const closeBtn = h("button", { type: "button", class: "ti-btn ti-primary" }, t("close"));
      const m = modal(
        isEdit ? t("editWinTitle") : t("deleteWinTitle"),
        [h("p", { class: "ti-modal-text ti-intro" }, isEdit ? t("editWinDesc") : t("deleteWinDesc")), listBox],
        [closeBtn],
        null,
        { size: "wide" }
      );
      closeBtn.addEventListener("click", m.close);
      render();
    }

    function openCreateCategory() {
      openCategoryModal(getCats, {
        intro: t("createWinDesc"),
        onDone: async () => {
          await refreshData();
        },
      });
    }

    // IDIOMA
    async function setLanguage(code) {
      const s = await api("PUT", "/settings", { language: code, language_chosen: true });
      applySettings(s);
      if (builtLang !== LANG) build(); // DEPENDIENDO DEL IDIOMA SELECCIONADO, RECONSTRUYE LA INTERFAZ (UI)
    }

    // CODIGO PRIORITARIO EJECUTADO SOLO 1 VEZ O DESPUES DE UN RESET
    // SELECTOR DE IDIOMA Y POR DEFECTO EN INGLES... (si... ese idioma. Ajo y agua supongo)
    function openLanguageModal() {
      if (langModalOpen) return;
      langModalOpen = true;
      let m = null;
      const grid = h(
        "div",
        { class: "ti-lang-grid" },
        LANGS.map((l) => {
          const b = h("button", { type: "button", class: "ti-lang-btn", "aria-label": l.name }, flagEl(l.code), h("span", { class: "ti-lang-name" }, l.name));
          b.addEventListener("click", async () => {
            try {
              await setLanguage(l.code);
              m.close();
            } catch (e) {
              toast(e.message, true);
            }
          });
          return b;
        })
      );
      m = modal(tEn("selectLanguage"), [grid], [], () => (langModalOpen = false), { size: "narrow", locked: true });
    }

    // CODIGO DE RESET, ELIMINA TODOS LOS AJUSTES Y DEVUELVE EL PROGRAMA A DEFECTO
    function openReset(afterReset) {
      const chk = h("input", { type: "checkbox", id: "ti-reset-tags" });
      const cancel = h("button", { type: "button", class: "ti-btn" }, t("cancel"));
      const confirmBtn = h("button", { type: "button", class: "ti-btn ti-danger-solid" }, t("resetConfirmWait", { n: COUNTDOWN }));
      confirmBtn.disabled = true;
      const warn = h("span", { class: "ti-warn-img" });
      warn.innerHTML = WARN_SVG;
      let remaining = COUNTDOWN;
      const timer = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearInterval(timer);
          confirmBtn.disabled = false;
          confirmBtn.textContent = t("resetConfirm");
        } else {
          confirmBtn.textContent = t("resetConfirmWait", { n: remaining });
        }
      }, 1000);

      const notice = h(
        "div",
        { class: "ti-warn" },
        warn,
        h(
          "div",
          { class: "ti-warn-text" },
          h("p", { class: "ti-warn-intro" }, t("resetIntro")),
          h("ul", null, h("li", null, t("resetItem1")), h("li", null, t("resetItem2")), h("li", null, t("resetItem3")))
        )
      );
      const check = h("label", { class: "ti-check", for: "ti-reset-tags" }, chk, h("span", null, t("resetDeleteTags")));
      const m = modal(t("resetTitle"), [notice, check], [cancel, confirmBtn], () => clearInterval(timer), { size: "reset" });
      m.box.classList.add("ti-pulse");
      cancel.addEventListener("click", m.close);
      confirmBtn.addEventListener("click", async () => {
        if (confirmBtn.disabled) return;
        confirmBtn.disabled = true;
        try {
          const res = await api("POST", "/reset", { delete_tags: chk.checked });
          data = { categories: res.categories, tags: res.tags };
          applySettings(res.settings);
          m.close();
          if (afterReset) afterReset();
          build();
          toast(t("resetDone"));
          openLanguageModal(); // EL RESET DEVUELVE A SU IDIOMA POR DEFECTO COMO SI FUESE LA PRIMERA VEZ
        } catch (e) {
          toast(e.message, true);
          confirmBtn.disabled = false;
        }
      });
      cancel.focus();
    }

    // OPCION DE AJUSTES EN EL UI
    function openSettings() {
      const holder = h("div", { class: "ti-settings" });
      const closeBtn = h("button", { type: "button", class: "ti-btn ti-primary" }, t("close"));
      let m = null;

      function renderSettings() {
        // COLUMNA DE LA IZQUIERDA
        const sw = h("input", { type: "checkbox", "aria-label": t("weightsTitle") });
        sw.checked = !!SETTINGS.show_weights;
        sw.addEventListener("change", async () => {
          try {
            applySettings(await api("PUT", "/settings", { show_weights: sw.checked }));
          } catch (e) {
            sw.checked = !sw.checked;
            toast(e.message, true);
          }
        });
        const weights = h(
          "section",
          { class: "ti-sec" },
          h(
            "div",
            { class: "ti-sec-row" },
            h("div", null, h("h4", { class: "ti-sec-title" }, t("weightsTitle")), h("p", { class: "ti-sec-desc" }, t("weightsDesc"))),
            h("label", { class: "ti-switch" }, sw, h("span", { class: "ti-slider" }))
          )
        );

        const cats = h(
          "section",
          { class: "ti-sec" },
          h("h4", { class: "ti-sec-title" }, t("catsHeading")),
          h("p", { class: "ti-sec-desc" }, t("catsDesc")),
          h(
            "div",
            { class: "ti-sec-btns" },
            h("button", { type: "button", class: "ti-btn", onclick: openCreateCategory }, t("catCreateBtn")),
            h("button", { type: "button", class: "ti-btn", onclick: () => openCategoryList("edit") }, t("catEditBtn")),
            h("button", { type: "button", class: "ti-btn", onclick: () => openCategoryList("delete") }, t("catDeleteBtn"))
          )
        );

        const langs = h(
          "section",
          { class: "ti-sec" },
          h("h4", { class: "ti-sec-title" }, t("languageHeading")),
          h("p", { class: "ti-sec-desc" }, t("languageDesc")),
          h(
            "div",
            { class: "ti-lang-grid ti-lang-grid-sm" },
            LANGS.map((l) => {
              const b = h("button", { type: "button", class: "ti-lang-btn" + (SETTINGS.language === l.code ? " ti-active" : ""), "aria-label": l.name }, flagEl(l.code), h("span", { class: "ti-lang-name" }, l.name));
              b.addEventListener("click", async () => {
                try {
                  await setLanguage(l.code);
                  m.titleEl.textContent = t("settingsTitle");
                  closeBtn.textContent = t("close");
                  renderSettings();
                } catch (e) {
                  toast(e.message, true);
                }
              });
              return b;
            })
          )
        );

        const reset = h(
          "section",
          { class: "ti-sec ti-sec-danger" },
          h(
            "div",
            { class: "ti-sec-row" },
            h("div", null, h("h4", { class: "ti-sec-title" }, t("resetHeading")), h("p", { class: "ti-sec-desc" }, t("resetDesc"))),
            h("button", { type: "button", class: "ti-btn ti-danger-solid ti-reset-btn", onclick: () => openReset(() => m.close()) }, t("resetBtn"))
          )
        );

        // COLUMNA DE LA DERECHA
        const safeUrl = /^https?:\/\//i.test(META.github || "") ? META.github : "";
        const github = safeUrl
          ? h("a", { class: "ti-link", href: safeUrl, target: "_blank", rel: "noopener noreferrer", title: safeUrl }, h("span", { class: "ti-link-main" }, "GitHub ↗"), h("span", { class: "ti-link-sub" }, t("openGithub")))
          : null;
        const about = h(
          "div",
          { class: "ti-brand" },
          window.TagInfoLogo ? h("img", { class: "ti-logo", src: window.TagInfoLogo, alt: "Trøjan Creations", draggable: "false" }) : null,
          h(
            "div",
            { class: "ti-brand-side" },
            h("span", { class: "ti-muted ti-brand-label" }, t("creator")),
            github,
            META.version ? h("span", { class: "ti-muted ti-brand-label" }, t("version") + " " + META.version) : null
          )
        );

        holder.replaceChildren(
          h("div", { class: "ti-settings-col" }, weights, cats),
          h("div", { class: "ti-settings-col" }, langs, reset),
          h("div", { class: "ti-settings-foot" }, about)
        );
      }

      m = modal(t("settingsTitle"), [holder], [closeBtn], null, { size: "settings" });
      closeBtn.addEventListener("click", m.close);
      renderSettings();
    }

    // RENDERIZADOR
    function fillFilter() {
      filterSel.replaceChildren(
        h("option", { value: "" }, t("allCategories")),
        ...data.categories.map((c) => h("option", { value: c.id }, catLabel(c))),
        h("option", { value: NONE }, t("noCategory"))
      );
      filterSel.value = filterCat;
    }

    function renderList() {
      let rows = data.tags.slice();
      if (filterCat === NONE) rows = rows.filter((tg) => !tg.category);
      else if (filterCat) rows = rows.filter((tg) => tg.category === filterCat);
      rows.sort(cmpTags);

      countEl.textContent = rows.length === data.tags.length ? String(rows.length) : t("countOf", { n: rows.length, m: data.tags.length });
      listEl.replaceChildren();
      if (!rows.length) {
        listEl.append(h("div", { class: "ti-empty" }, data.tags.length ? t("emptyCat") : t("emptyAll")));
        return;
      }
      listEl.append(h("div", { class: "ti-row ti-row-head" }, h("div", null, t("category")), h("div", null, t("tag")), h("div", null, t("description")), h("div", null)));
      for (const tg of rows) {
        const cat = catOf(data.categories, tg.category);
        listEl.append(
          h(
            "div",
            { class: "ti-row" },
            h("div", { class: "ti-row-cat" }, cat ? catLabel(cat) : h("span", { class: "ti-muted" }, t("noCategory"))),
            h("div", { class: "ti-row-tag" }, tg.tag),
            h("div", { class: "ti-row-desc" }, tg.description || h("span", { class: "ti-muted" }, t("noDesc"))),
            h(
              "div",
              { class: "ti-row-actions" },
              h("button", { type: "button", class: "ti-btn", onclick: () => openEdit(tg) }, t("edit")),
              h("button", { type: "button", class: "ti-btn ti-danger", onclick: () => confirmDelete(tg) }, t("remove"))
            )
          )
        );
      }
    }

    function renderAll() {
      if (filterCat && filterCat !== NONE && !catOf(data.categories, filterCat)) filterCat = "";
      fillFilter();
      const current = initialized ? createSel.value() : data.categories.length ? data.categories[0].id : "";
      initialized = true;
      createSel.fill(current);
      renderList();
    }

    // CONSTRUYE O RECONSTRUYE LA UI DEPENDIENDO DEL IDIOMA SELECCIONADO
    function build() {
      const prevTag = inTag ? inTag.value : "";
      const prevDesc = inDesc ? inDesc.value : "";
      const prevCat = createSel ? createSel.value() : null;
      builtLang = LANG;
      built = true;

      createSel = categorySelect(getCats, prevCat == null ? "" : prevCat, askNew);
      initialized = prevCat != null;
      inTag = h("input", { type: "text", class: "ti-input", maxlength: TAG_MAX, autocomplete: "off", spellcheck: "false", placeholder: t("tagPh") });
      inDesc = h("textarea", { class: "ti-input ti-textarea", rows: 5, maxlength: DESC_MAX, placeholder: t("descPh") });
      inTag.value = prevTag;
      inDesc.value = prevDesc;
      createErr = h("div", { class: "ti-error", role: "alert" });
      createBtn = h("button", { type: "button", class: "ti-btn ti-primary" }, t("createTag"));
      settingsBtn = h("button", { type: "button", class: "ti-btn" }, t("settings"));
      filterSel = h("select", { class: "ti-input ti-select ti-filter", "aria-label": t("filterAria") });
      countEl = h("span", { class: "ti-count" }, "0");
      listEl = h("div", { class: "ti-list" });

      createBtn.addEventListener("click", create);
      settingsBtn.addEventListener("click", openSettings);
      inTag.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          inDesc.focus();
        }
      });
      inDesc.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          create();
        }
      });
      filterSel.addEventListener("change", () => {
        filterCat = filterSel.value;
        renderList();
      });

      root.replaceChildren(
        h(
          "div",
          { class: "ti-layout" },
          h(
            "section",
            { class: "ti-card" },
            h("h3", { class: "ti-h" }, t("newTag")),
            field(t("category"), createSel.el),
            field(t("tag"), inTag),
            field(t("description"), inDesc),
            createErr,
            h("div", { class: "ti-actions ti-actions-split" }, settingsBtn, createBtn)
          ),
          h(
            "section",
            { class: "ti-card" },
            h("div", { class: "ti-list-head" }, h("h3", { class: "ti-h" }, t("tags")), countEl, h("div", { class: "ti-spacer" }), filterSel),
            listEl
          )
        )
      );
      renderAll();
    }

    async function refreshData() {
      const res = await api("GET", "/data");
      data = { categories: res.categories, tags: res.tags };
      META = res.meta || META;
      applySettings(res.settings);
      if (!built || builtLang !== LANG) build();
      else renderAll();
    }

    function showLoadError(e) {
      const box = built ? listEl : root;
      box.replaceChildren(h("div", { class: "ti-empty ti-error" }, t("loadError", { msg: e.message })));
    }

    async function onVisible() {
      try {
        await refreshData();
      } catch (e) {
        showLoadError(e);
        return;
      }
      if (!SETTINGS.language_chosen) openLanguageModal();
    }

    refreshData().catch(showLoadError);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) onVisible();
      }).observe(root);
    } else {
      onVisible();
    }
  }

  // PANEL FLOTANTE (txt2img / img2img)
  let panelEl = null;
  let railEl = null;
  let listPane = null;
  let searchEl = null;
  let closeEl = null;
  let tipEl = null;
  let anchorBtn = null;
  let fpData = { categories: [], tags: [] };
  let fpCat = ""; // "" = TODOS LOS TAGS, NONE = SIN CATEGORÍA
  let fpQuery = "";
  const weights = new Map();

  const isOpen = () => !!panelEl && panelEl.classList.contains("ti-open");
  const promptPrefix = () => (anchorBtn ? anchorBtn.id.replace("_taginfo_btn", "") : "");
  const weightOf = (tg) => weights.get(tg.id) || W_DEF;
  const fmtWeight = (w) => String(Number((w / 10).toFixed(1)));

  function updateToolTitles() {
    for (const b of document.querySelectorAll(".ti-tool-btn")) b.title = t("btnTitle");
  }

  function hideTip() {
    if (tipEl) tipEl.style.display = "none";
  }

  function showTip(el, text) {
    tipEl.textContent = text || t("noDesc");
    tipEl.classList.toggle("ti-tip-empty", !text);
    tipEl.style.display = "block";
    const pr = panelEl.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const tr = tipEl.getBoundingClientRect();
    let left = pr.left - tr.width - 8;
    if (left < 8) left = Math.min(pr.right + 8, window.innerWidth - tr.width - 8);
    left = Math.max(8, left);
    const top = Math.max(8, Math.min(er.top, window.innerHeight - tr.height - 8));
    tipEl.style.left = left + "px";
    tipEl.style.top = top + "px";
  }

  function positionPanel() {
    if (!isOpen() || !anchorBtn) return;
    const ref = app().getElementById(promptPrefix() + "_generate_box") || anchorBtn;
    const r = ref.getBoundingClientRect();
    const top = Math.max(8, Math.min(r.top, window.innerHeight - 280));
    panelEl.style.top = top + "px";
    panelEl.style.maxHeight = window.innerHeight - top - 16 + "px";
  }

  function closePanel() {
    hideTip();
    if (panelEl) panelEl.classList.remove("ti-open");
    anchorBtn = null;
  }

  // CODIGO DONDE AÑADE EL TAG AL FINAL DEL PROMPT POSITIVO CON SU FORMATO Y PESO SELECCIONADO (POR DEFECTO A 1)
  function addToPrompt(tg) {
    const prefix = promptPrefix();
    const ta = prefix ? app().querySelector("#" + prefix + "_prompt textarea") : null;
    if (!ta) {
      toast(t("noPrompt"), true);
      return;
    }
    const w = SETTINGS.show_weights ? weightOf(tg) : W_DEF;
    const piece = w === W_DEF ? tg.tag : "(" + tg.tag + ":" + fmtWeight(w) + ")";
    const current = ta.value.replace(/\s+$/, "");
    let next;
    if (!current) next = piece;
    else if (current.endsWith(",")) next = current + " " + piece;
    else next = current + ", " + piece;
    ta.value = next;
    ta.dispatchEvent(new Event("input", { bubbles: true })); // avisa a Gradio y al contador de tokens
    cursorNote(t("added", { tag: piece }));
  }

  function weightControls(tg) {
    const val = h("span", { class: "ti-w-val" });
    const plus = h("button", { type: "button", class: "ti-w-btn ti-w-plus", title: t("incWeight"), "aria-label": t("incWeight") }, "+0.1");
    const minus = h("button", { type: "button", class: "ti-w-btn ti-w-minus", title: t("decWeight"), "aria-label": t("decWeight") }, "-0.1");
    function sync() {
      const w = weightOf(tg);
      val.textContent = fmtWeight(w);
      val.classList.toggle("ti-w-changed", w !== W_DEF);
      plus.disabled = w >= W_MAX;
      minus.disabled = w <= W_MIN;
    }
    function step(d) {
      weights.set(tg.id, Math.min(W_MAX, Math.max(W_MIN, weightOf(tg) + d)));
      sync();
    }
    plus.addEventListener("click", (e) => {
      e.stopPropagation();
      step(1);
    });
    minus.addEventListener("click", (e) => {
      e.stopPropagation();
      step(-1);
    });
    sync();
    return h("span", { class: "ti-weight" }, val, plus, minus);
  }

  function renderRail() {
    railEl.replaceChildren();
    const buttons = [{ id: "", name: t("all"), icon: { type: "emoji", value: "🏷️" } }, ...fpData.categories];
    if (fpData.tags.some((tg) => !tg.category)) buttons.push({ id: NONE, name: t("noCategory"), icon: { type: "emoji", value: "❔" } });
    for (const c of buttons) {
      const b = h("button", { type: "button", class: "ti-rail-btn" + (fpCat === c.id ? " ti-active" : ""), "aria-label": catLabel(c) }, iconEl(c.icon));
      b.addEventListener("mouseenter", () => showTip(b, catLabel(c)));
      b.addEventListener("mouseleave", hideTip);
      b.addEventListener("focus", () => showTip(b, catLabel(c)));
      b.addEventListener("blur", hideTip);
      b.addEventListener("click", () => {
        fpCat = c.id;
        fpQuery = "";
        searchEl.value = "";
        railEl.classList.remove("ti-rail-dim");
        renderRail();
        renderFloatingTags();
      });
      railEl.append(b);
    }
  }

  function renderFloatingTags() {
    hideTip();
    listPane.replaceChildren();
    const q = norm(fpQuery.trim());
    let items = fpData.tags.slice();
    if (q) {
      // EL BUSCADOR IGNORA LA CATEGORIA Y MUESTRA TODOS LOS RESULTADOS DONDE COINCIDAN
      items = items.filter((tg) => norm(tg.tag).includes(q) || norm(tg.description).includes(q));
    } else if (fpCat === NONE) {
      items = items.filter((tg) => !tg.category);
    } else if (fpCat) {
      items = items.filter((tg) => tg.category === fpCat);
    }
    items.sort(cmpTags);

    if (!items.length) {
      const msg = q ? t("noResults") : fpData.tags.length ? t("emptyCat") : t("noTagsHint");
      listPane.append(h("div", { class: "ti-floating-msg" }, msg));
      return;
    }
    const mixed = !!q || fpCat === "";
    for (const tg of items) {
      const item = h(
        "div",
        { class: "ti-item", tabindex: "0", role: "button" },
        h("span", { class: "ti-item-tag" }, tg.tag),
        mixed ? h("span", { class: "ti-item-cat" }, catName(fpData.categories, tg.category)) : null,
        SETTINGS.show_weights ? weightControls(tg) : null
      );
      item.addEventListener("mouseenter", () => showTip(item, tg.description));
      item.addEventListener("mouseleave", hideTip);
      item.addEventListener("focus", () => showTip(item, tg.description));
      item.addEventListener("blur", hideTip);
      item.addEventListener("click", () => addToPrompt(tg));
      item.addEventListener("keydown", (e) => {
        if (e.target === item && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          addToPrompt(tg);
        }
      });
      listPane.append(item);
    }
  }

  function refreshPanelTexts() {
    searchEl.placeholder = t("searchPh");
    searchEl.setAttribute("aria-label", t("searchAria"));
    railEl.setAttribute("aria-label", t("categoriesAria"));
    closeEl.title = t("closeAria");
    closeEl.setAttribute("aria-label", t("closeAria"));
  }

  function ensureFloating() {
    if (panelEl) return;
    searchEl = h("input", { type: "search", class: "ti-search", autocomplete: "off", spellcheck: "false" });
    searchEl.addEventListener("input", () => {
      fpQuery = searchEl.value;
      railEl.classList.toggle("ti-rail-dim", !!fpQuery.trim());
      renderFloatingTags();
    });
    railEl = h("nav", { class: "ti-rail" });
    listPane = h("div", { class: "ti-fp-list" });
    closeEl = h("button", { type: "button", class: "ti-x", onclick: closePanel }, "✕");
    panelEl = h(
      "div",
      { class: "ti-floating", role: "dialog", "aria-label": "TagInfo" },
      h("div", { class: "ti-fp-head" }, h("span", { class: "ti-fp-title", "aria-hidden": "true" }, "🏷️"), searchEl, closeEl),
      h("div", { class: "ti-fp-body" }, railEl, listPane)
    );
    tipEl = h("div", { class: "ti-tip", role: "tooltip" });
    document.body.append(panelEl, tipEl);
    refreshPanelTexts();

    document.addEventListener(
      "mousedown",
      (e) => {
        if (!isOpen()) return;
        const el = e.target;
        if (panelEl.contains(el) || (el.closest && el.closest(".ti-tool-btn"))) return;
        closePanel();
      },
      true
    );
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && isOpen()) closePanel();
      },
      true
    );
    window.addEventListener("resize", positionPanel);
    window.addEventListener("scroll", hideTip, true);
  }

  async function openPanel(btn) {
    ensureFloating();
    anchorBtn = btn;
    hideTip();
    fpQuery = "";
    searchEl.value = "";
    railEl.classList.remove("ti-rail-dim");
    railEl.replaceChildren();
    listPane.replaceChildren(h("div", { class: "ti-floating-msg" }, t("loading")));
    panelEl.classList.add("ti-open");
    positionPanel();
    try {
      const res = await api("GET", "/data");
      fpData = { categories: res.categories, tags: res.tags };
      META = res.meta || META;
      applySettings(res.settings);
      refreshPanelTexts();
      if (fpCat && fpCat !== NONE && !catOf(fpData.categories, fpCat)) fpCat = "";
      if (fpCat === NONE && !fpData.tags.some((tg) => !tg.category)) fpCat = "";
      renderRail();
      renderFloatingTags();
      searchEl.focus({ preventScroll: true });
    } catch (e) {
      listPane.replaceChildren(h("div", { class: "ti-floating-msg ti-error" }, t("loadErr", { msg: e.message })));
    }
    positionPanel();
  }

  function togglePanel(btn) {
    if (isOpen() && anchorBtn === btn) closePanel();
    else openPanel(btn);
  }

  function ensureButtons() {
    const a = app();
    for (const prefix of ["txt2img", "img2img"]) {
      const id = prefix + "_taginfo_btn";
      if (a.getElementById(id)) continue;
      // La fila de botones bajo Generate contiene el botón de borrar prompt.
      const clear = a.getElementById(prefix + "_clear_prompt");
      const row = (clear && clear.parentElement) || a.getElementById(prefix + "_tools");
      if (!row) continue;
      // Copia las clases del botón vecino (incluye las clases de Gradio que dan el borde y el fondo).
      const sibClass = clear && clear.className ? clear.className : "lg secondary gradio-button tool";
      const btn = h("button", { id, type: "button", class: sibClass + " ti-tool-btn", title: t("btnTitle"), "aria-label": "TagInfo" }, "🏷️");
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePanel(btn);
      });
      row.append(btn);
    }
  }

  // ARRANQUE DEL PROGRAMA
  function tick() {
    const root = app().getElementById("taginfo_root");
    if (root && !root.dataset.tiMounted) mountManager(root);
    ensureButtons();
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      tick();
    });
  }

  function start() {
    tick();
    api("GET", "/data")
      .then((res) => {
        META = res.meta || META;
        applySettings(res.settings);
      })
      .catch(() => {});
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }

  if (typeof onUiLoaded === "function") onUiLoaded(start);
  else document.addEventListener("DOMContentLoaded", start);
})();
