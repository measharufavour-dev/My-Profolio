/* Portfolio behaviour. Content comes from data.js; every effect is a small named function. */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ── Tiny template helper: build elements from data without repeating markup ── */
  const html = (strings, ...vals) =>
    strings.reduce((out, s, i) => out + s + (vals[i] ?? ""), "");
  const mount = (selector, items, template) => {
    $(selector).innerHTML = items.map(template).join("");
  };
  const slugify = (text) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  // A project = your entry in data.js + the optional extra detail in cases.js (matched by title).
  const withCase = (p) => ({
    ...p,
    ...(typeof CASES !== "undefined" ? CASES[slugify(p.title)] : {}),
    slug: slugify(p.title),
  });
  const NAV = [
    { label: "Home", href: "index.html" },
    { label: "Projects", href: "projects.html", also: ["project.html"] },
    { label: "About", href: "about.html" },
    { label: "Resume", href: "resume.html" },
    { label: "Contact", href: "contact.html" },
  ];
  const currentFile = () => location.pathname.split("/").pop() || "index.html";
  const copyText = async (text, button) => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select and copy";
    }
    setTimeout(() => (button.textContent = "Copy"), 1800);
  };
  const stackList = (stack) =>
    Array.isArray(stack)
      ? stack
      : String(stack)
          .split("·")
          .map((t) => t.trim());

  const templates = {
    project: (p) =>
      html` <article class="proj">
        <div class="shot" data-reveal data-tilt>
          <img
            src="${p.img}"
            alt="${p.alt}"
            loading="lazy"
            width="900"
            height="614"
          />
        </div>
        <div data-reveal style="--i:2">
          <span class="tag" data-kind="${p.tag}">${p.tag}</span>
          <h3>${p.title}</h3>
          <p>${p.text}</p>
          <p class="stack">${stackList(p.stack).join(" · ")}</p>
          <a class="more" href="project.html#${slugify(p.title)}"
            >Case study →</a
          >
          <a class="more alt" href="${p.href}" target="_blank" rel="noopener"
            >Live site ↗</a
          >
        </div>
      </article>`,
    card: (p, i) =>
      html` <a
        class="card"
        href="project.html#${p.slug}"
        data-reveal
        data-tilt
        style="--i:${i}"
      >
        <img
          src="${p.img}"
          alt="${p.alt}"
          loading="lazy"
          width="900"
          height="614"
        />
        <div class="card-body">
          <span class="tag" data-kind="${p.tag}">${p.tag}</span>
          <h3>${p.title}</h3>
          <p>${p.summary ?? p.text}</p>
          <span class="more">View case study →</span>
        </div>
      </a>`,
    chip: (label) =>
      `<button class="chip" type="button" aria-pressed="false" data-filter="${label}">${label}</button>`,
    li: (text) => `<li>${text}</li>`,
    case: (p, next) =>
      html` <a class="back" href="projects.html">← All projects</a>
        <span class="tag" data-kind="${p.tag}" data-reveal>${p.tag}</span>
        <h1 class="page-title" data-split>${p.title}</h1>
        <p class="lede" data-reveal>${p.text}</p>
        <div class="shot big" data-reveal data-tilt>
          <img src="${p.img}" alt="${p.alt}" width="900" height="614" />
        </div>
        <div class="facts">
          <section data-reveal>
            <h2>What it does</h2>
            <ul class="ticks">
              ${(p.features ?? []).map(templates.li).join("")}
            </ul>
          </section>
          <aside data-reveal style="--i:2">
            ${p.role ? `<h3>My role</h3><p>${p.role}</p>` : ""}
            <h3>Built with</h3>
            <p class="chips">
              ${stackList(p.stack)
                .map((t) => `<span class="chip static">${t}</span>`)
                .join("")}
            </p>
            ${p.note ? `<h3>Honest label</h3><p>${p.note}</p>` : ""}
            <a
              class="btn pri liquid-btn"
              href="${p.href}"
              target="_blank"
              rel="noopener"
              ><span>Open the live site ↗</span></a
            >
          </aside>
        </div>
        <a class="next" href="project.html#${next.slug}" data-reveal
          ><small>Next project</small><strong>${next.title} →</strong></a
        >`,
    nav: (n) =>
      `<li><a href="${n.href}"${[n.href, ...(n.also ?? [])].includes(currentFile()) ? ' class="on" aria-current="page"' : ""}>${n.label}</a></li>`,
    principle: (x, i) =>
      html`<article class="glass principle" data-reveal style="--i:${i}">
        <h3>${x.title}</h3>
        <p>${x.text}</p>
      </article>`,
    job: (j) =>
      html` <article class="job" data-reveal>
        <p class="when">${j.when}</p>
        <div>
          <h3>${j.role}</h3>
          <p class="org">${j.org}</p>
          <ul class="ticks">
            ${j.points.map(templates.li).join("")}
          </ul>
        </div>
      </article>`,
    skillGroup: (g) =>
      html`<div data-reveal>
        <h3>${g.group}</h3>
        <p class="chips">
          ${g.items
            .map((t) => `<span class="chip static">${t}</span>`)
            .join("")}
        </p>
      </div>`,
    cert: (c) => `<li><strong>${c.name}</strong> <span>${c.by}</span></li>`,
    resumeProject: (p) =>
      html`<li>
        <a href="project.html#${slugify(p.title)}"
          ><strong>${p.title}</strong></a
        >
        <span class="tag small" data-kind="${p.tag}">${p.tag}</span><br /><span
          class="muted"
          >${stackList(p.stack).join(" · ")}</span
        >
      </li>`,
    reach: (r) =>
      html` <div class="reach-row glass" data-reveal>
        <small>${r.label}</small>
        ${r.href
          ? `<a class="big sm" href="${r.href}" target="_blank" rel="noopener">${r.text}</a>`
          : `<span class="big sm">${r.text}</span>`}
        ${r.copy
          ? `<button class="chip" type="button" data-copy="${r.copy}">Copy</button>`
          : ""}
      </div>`,
    tool: (name) => `<span>${name}</span>`,
    kind: (k, i) =>
      html` <figure data-reveal data-tilt style="--i:${i}">
        <img src="${k.img}" alt="${k.alt}" loading="lazy" />
      </figure>`,
  };

  const maybe = (sel) => document.querySelector(sel); // each page only has some of these

  function renderChrome() {
    const set = (id, href, text) => {
      const a = maybe(id);
      if (!a) return;
      a.href = href;
      if (text) a.textContent = text;
    };
    set("#email", `mailto:${SITE.email}`, SITE.email);
    set("#phone", `tel:+${SITE.phoneIntl}`, SITE.phone);
    set("#wa", `https://wa.me/${SITE.phoneIntl}`);
    set("#gh", SITE.github);
  }

  const pages = {
    home() {
      mount("#projects", PROJECTS, templates.project);
      mount("#words", KIND_WORDS, templates.kind);
      // Tools are listed twice so the marquee loops seamlessly (-50% translate).
      mount("#tools", [...TOOLS, ...TOOLS], templates.tool);
    },
    projects() {
      const all = PROJECTS.map(withCase);
      mount(
        "#filters",
        ["All", ...new Set(all.map((p) => p.tag))],
        templates.chip,
      );
      const show = (kind) => {
        mount(
          "#grid",
          kind === "All" ? all : all.filter((p) => p.tag === kind),
          templates.card,
        );
        $$("#filters .chip").forEach((c) =>
          c.setAttribute("aria-pressed", String(c.dataset.filter === kind)),
        );
        $$("#grid [data-reveal]").forEach((el) => el.classList.add("in"));
        if (finePointer && !reducedMotion) {
          trackPointer("#grid .card");
          tilt("#grid [data-tilt]", 5);
        }
      };
      maybe("#filters").addEventListener("click", (e) => {
        const chip = e.target.closest(".chip");
        if (chip) show(chip.dataset.filter);
      });
      show("All");
    },
    project() {
      const all = PROJECTS.map(withCase);
      const render = () => {
        const found = all.findIndex((p) => p.slug === location.hash.slice(1));
        const i = Math.max(found, 0);
        document.title = `${all[i].title} — Favour Ayomide Measharu`;
        maybe("#case").innerHTML = templates.case(
          all[i],
          all[(i + 1) % all.length],
        );
        $$("#case [data-reveal], #case [data-split]").forEach((el) =>
          el.classList.add("in"),
        );
        scrollTo(0, 0);
      };
      addEventListener("hashchange", render); // "Next project" changes only the hash
      render();
    },
    about() {
      mount("#principles", PROFILE.principles, templates.principle);
      maybe("#about-text").innerHTML = PROFILE.about
        .map((t) => `<p data-reveal>${t}</p>`)
        .join("");
      maybe("#learning").textContent = PROFILE.learning;
    },
    resume() {
      maybe("#summary").textContent = PROFILE.summary;
      mount("#jobs", PROFILE.experience, templates.job);
      mount("#cv-projects", PROJECTS, templates.resumeProject);
      mount("#skills", PROFILE.skills, templates.skillGroup);
      mount("#certs", PROFILE.certifications, templates.cert);
      maybe("#education").textContent = PROFILE.education;
      maybe("#resume-contact").innerHTML =
        `${SITE.email} · ${SITE.phone} · ${PROFILE.location}`;
    },
    contact() {
      mount(
        "#reach",
        [
          { label: "Email", text: SITE.email, copy: SITE.email },
          { label: "Phone", text: SITE.phone, copy: SITE.phone },
          {
            label: "WhatsApp",
            text: "Chat with me",
            href: `https://wa.me/${SITE.phoneIntl}`,
          },
          { label: "GitHub", text: "measharufavour-dev", href: SITE.github },
          { label: "Location", text: PROFILE.location },
        ],
        templates.reach,
      );
      maybe("#reach").addEventListener("click", (e) => {
        const b = e.target.closest("[data-copy]");
        if (b) copyText(b.dataset.copy, b);
      });
      // The WhatsApp link is rebuilt as you type, so it is always a plain, tappable link.
      const [name, msg, send] = ["#c-name", "#c-msg", "#send"].map(maybe);
      const update = () => {
        const text = `Hi Favour, I'm ${name.value.trim() || "(your name)"}. ${msg.value.trim()}`;
        send.href = `https://wa.me/${SITE.phoneIntl}?text=${encodeURIComponent(text)}`;
        send.toggleAttribute("aria-disabled", !msg.value.trim());
      };
      [name, msg].forEach((el) => el.addEventListener("input", update));
      maybe("#msg").addEventListener("submit", (e) => e.preventDefault());
      update();
    },
  };

  /* ── Hero/heading text: wrap each word so it can slide up one after another ── */
  function splitWords(el) {
    let n = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part.trim()) return frag.append(part);
            const w = document.createElement("span");
            w.className = "word";
            w.style.setProperty("--i", n++);
            w.textContent = part;
            frag.append(w);
          });
          child.replaceWith(frag);
        } else walk(child);
      });
    };
    walk(el);
  }

  /* ── Reveal on scroll ── */
  function revealOnScroll() {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
    );
    $$("[data-reveal], [data-split]").forEach((el) => io.observe(el));
  }

  /* ── Scroll progress bar + active nav link ── */
  function scrollUI() {
    const bar = $(".progress");
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--p", max > 0 ? scrollY / max : 0);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ── Pointer position → CSS variables (--mx/--my) for glass glare and liquid buttons ── */
  function trackPointer(selector) {
    $$(selector).forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }

  /* ── 3D tilt (reads the same pointer position, writes --rx/--ry) ── */
  function tilt(selector, max = 7) {
    $$(selector).forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${x * max}deg`);
        el.style.setProperty("--rx", `${-y * max}deg`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ── A liquid blob that chases the cursor with easing (requestAnimationFrame + lerp) ── */
  function liquidFollower() {
    const blob = $(".follow");
    const target = { x: innerWidth / 2, y: innerHeight / 2 };
    const pos = { ...target };
    addEventListener("pointermove", (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
    });
    const frame = () => {
      pos.x = lerp(pos.x, target.x, 0.07);
      pos.y = lerp(pos.y, target.y, 0.07);
      const speed = clamp(
        Math.hypot(target.x - pos.x, target.y - pos.y) / 300,
        0,
        0.5,
      ); // stretch when moving fast
      blob.style.transform = `translate(${pos.x - blob.offsetWidth / 2}px, ${pos.y - blob.offsetHeight / 2}px) scale(${1 + speed}, ${1 - speed / 2})`;
      requestAnimationFrame(frame);
    };
    frame();
  }

  /* ── Download buttons: plain links on a normal host; inside the Claude preview they use its save dialog ── */
  async function enableDownloads() {
    const links = $$("a[download]");
    if (!links.length || !window.claude?.use) return;
    const downloads = await window.claude.use("downloads").catch(() => null);
    if (!downloads) return;
    links.forEach((a) => {
      const file = fetch(a.href).then((r) => r.blob()); // fetched ahead so the click can save at once
      a.addEventListener("click", async (e) => {
        e.preventDefault();
        try {
          await downloads.save({
            filename: a.getAttribute("download"),
            data: await file,
          });
        } catch {
          /* viewer declined */
        }
      });
    });
  }

  /* ── Phone menu: a button that opens the nav links ── */
  function mobileMenu() {
    const nav = $("nav");
    const btn = document.createElement("button");
    btn.className = "menu-btn";
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "nav-links");
    btn.innerHTML =
      '<span class="bars" aria-hidden="true"></span><span>Menu</span>';
    nav.append(btn);
    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
    };
    btn.addEventListener("click", () =>
      setOpen(!nav.classList.contains("open")),
    );
    nav.addEventListener(
      "click",
      (e) => e.target.closest("a") && setOpen(false),
    );
    document.addEventListener(
      "click",
      (e) => !nav.contains(e.target) && setOpen(false),
    );
    addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
  }

  /* ── Boot ── */
  document.documentElement.classList.add("js");
  mount("#nav-links", NAV, templates.nav);
  mobileMenu();
  renderChrome();
  pages[document.documentElement.dataset.page ?? "home"]?.();
  $$("[data-split]").forEach(splitWords);
  revealOnScroll();
  scrollUI();
  enableDownloads();
  if (finePointer && !reducedMotion) {
    trackPointer(".btn, .shot, .words figure, .card");
    tilt("[data-tilt]");
    liquidFollower();
  }
})();
