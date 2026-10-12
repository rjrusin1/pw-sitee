(() => {
  const QUOTE_EMAIL = "rmrpowerwash@gmail.com";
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

  // Floating bubbles in the hero
  const bubbles = document.querySelector(".bubbles");
  if (bubbles) {
    for (let i = 0; i < 18; i++) {
      const b = document.createElement("span");
      const size = 6 + Math.random() * 22;
      b.style.width = b.style.height = `${size}px`;
      b.style.left = `${Math.random() * 100}%`;
      b.style.animationDuration = `${9 + Math.random() * 12}s`;
      b.style.animationDelay = `${-Math.random() * 20}s`;
      bubbles.appendChild(b);
    }
  }

  // Before / after sliders
  document.querySelectorAll(".ba").forEach((ba) => {
    const range = ba.querySelector(".ba-range");
    const setPos = (v) => ba.style.setProperty("--pos", `${v}%`);
    let touched = false;
    range.addEventListener("input", (e) => {
      touched = true;
      setPos(e.target.value);
    });

    // Gentle wiggle the first time a slider scrolls into view, so it reads as interactive
    if (reducedMotion) return;
    const wiggle = () => {
      const start = performance.now();
      const step = (t) => {
        if (touched) return;
        const p = Math.min((t - start) / 2200, 1);
        const v = 50 + Math.sin(p * Math.PI * 2) * 30 * (1 - p);
        setPos(v);
        range.value = v;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        seen.disconnect();
        setTimeout(wiggle, 600);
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

      // Hand off to the visitor's email app
      const data = new FormData(form);
      const services = data.getAll("services");
      const body = [
        `Property type: ${data.get("type")}`,
        `Name: ${data.get("name")}`,
        `Phone: ${data.get("phone")}`,
        `Email: ${data.get("email")}`,
        `Town / ZIP: ${data.get("town")}`,
        `Services: ${services.length ? services.join(", ") : "Not sure yet"}`,
        "",
        data.get("message") || "",
      ].join("\n");
      const subject = `Free estimate request: ${data.get("type")} – ${data.get("town")}`;
      window.location.href = `mailto:${QUOTE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      status.className = "form-status ok";
      status.textContent = "Thanks! Your email app should open with your request ready to send.";
    });
    form.querySelectorAll("input[required]").forEach((input) =>
      input.addEventListener("input", () => input.classList.remove("invalid"))
    );
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
