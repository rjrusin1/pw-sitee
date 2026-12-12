(() => {
  const QUOTE_EMAIL = "rmrpowerwash@gmail.com";
  // Web3Forms public access key (safe to ship in client code); requests are emailed to QUOTE_EMAIL
  const WEB3FORMS_KEY = "ddfd76c4-e632-4ec0-bc87-e744a8fd89e6";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header background on scroll
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Mobile menu
  const toggle = document.getElementById("nav-toggle");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.querySelector(".nav-back")?.addEventListener("click", () => { setMenu(false); toggle.focus(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
  });

  // Commercial dropdown: tap/click toggles; hover opens on desktop
  document.querySelectorAll(".nav-drop").forEach((drop) => {
    const btn = drop.querySelector(".nav-drop-btn");
    const set = (open) => {
      drop.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
    };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      set(!drop.classList.contains("open"));
    });
    const hover = matchMedia("(hover: hover) and (min-width: 921px)");
    drop.addEventListener("mouseenter", () => hover.matches && set(true));
    drop.addEventListener("mouseleave", () => hover.matches && set(false));
    document.addEventListener("click", (e) => { if (!drop.contains(e.target)) set(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drop.classList.contains("open")) { set(false); btn.focus(); }
    });
  });

  // Header wash animation: skip it (and its grime) for reduced-motion users
  if (reducedMotion) document.querySelectorAll(".page-bg .dirt").forEach((g) => g.remove());

  // Before / after sliders
  document.querySelectorAll(".ba").forEach((ba) => {
    const range = ba.querySelector(".ba-range");
    const setPos = (v) => ba.style.setProperty("--pos", `${v}%`);
    let touched = false;
    range.addEventListener("input", (e) => {
      touched = true;
      setPos(e.target.value);
    });

    // The first time a slider scrolls into view, start it fully dirty, wash all
    // the way across to show the clean result, then settle in the middle
    if (reducedMotion) return;
    setPos(100);
    range.value = 100;
    const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const WASH = 2400, HOLD = 700, SETTLE = 1000;
    const wash = () => {
      const start = performance.now();
      ba.classList.add("washing");
      const step = (t) => {
        if (touched) return ba.classList.remove("washing");
        const e = t - start;
        let v;
        if (e < WASH) v = 100 - 100 * ease(e / WASH);
        else if (e < WASH + HOLD) { v = 0; ba.classList.remove("washing"); }
        else v = 50 * ease(Math.min((e - WASH - HOLD) / SETTLE, 1));
        setPos(v);
        range.value = v;
        if (e < WASH + HOLD + SETTLE) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        seen.disconnect();
        setTimeout(wash, 400);
      }
    }, { threshold: 0.5 });
    seen.observe(ba);
  });

  // Reveal on scroll
  const reveals = document.querySelectorAll(".reveal");
  const showAll = () => reveals.forEach((el) => el.classList.add("in"));
  if ("IntersectionObserver" in window) {
    let observing = false;
    const io = new IntersectionObserver(
      (entries) => {
        observing = true;
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 3) * 90}ms`;
      io.observe(el);
    });
    // Some embedded viewers never report intersections; don't leave content hidden there
    setTimeout(() => { if (!observing) showAll(); }, 1500);
  } else {
    showAll();
  }

  // Quote form
  const form = document.getElementById("quote-form");
  if (form) {
    // quote.html?type=Commercial preselects the property type
    const type = new URLSearchParams(location.search).get("type");
    const radio = type && form.querySelector(`.seg input[value="${CSS.escape(type)}"]`);
    if (radio) radio.checked = true;

    const status = document.getElementById("form-status");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      form.querySelectorAll("input[required]").forEach((input) => {
        const valid = input.value.trim() && input.checkValidity();
        input.classList.toggle("invalid", !valid);
        if (!valid) ok = false;
      });
      if (!ok) {
        status.className = "form-status err";
        status.textContent = "Please fill in the highlighted fields.";
        return;
      }

      // Send straight to Web3Forms, which emails the request to us
      const data = new FormData(form);
      const services = data.getAll("services");
      const payload = {
        access_key: WEB3FORMS_KEY,
        subject: `Free estimate request: ${data.get("type")} – ${data.get("town")}`,
        from_name: "RMR Powerwash website",
        replyto: data.get("email"),
        botcheck: form.querySelector('[name="botcheck"]').checked,
        "Property type": data.get("type"),
        Name: data.get("name"),
        Phone: data.get("phone"),
        Email: data.get("email"),
        "Town / ZIP": data.get("town"),
        Services: services.length ? services.join(", ") : "Not sure yet",
        Notes: data.get("message") || "",
      };

      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      status.className = "form-status";
      status.textContent = "Sending...";

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })
        .then((res) => res.json())
        .then((json) => {
          if (!json.success) throw new Error(json.message);
          form.reset();
          status.className = "form-status ok";
          status.textContent = "Thanks! Your request is in. We'll get back to you soon, usually the same day.";
        })
        .catch(() => {
          status.className = "form-status err";
          status.innerHTML = `Sorry, that didn't go through. Please call <a href="tel:+19733781901">(973) 378-1901</a> or email <a href="mailto:${QUOTE_EMAIL}">${QUOTE_EMAIL}</a>.`;
        })
        .finally(() => { button.disabled = false; });
    });
    form.querySelectorAll("input[required]").forEach((input) =>
      input.addEventListener("input", () => input.classList.remove("invalid"))
    );
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
