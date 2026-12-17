/* ============================================================
   JO'S KILN — behaviour
   Reads js/config.js (window.JK_CONFIG). Everything degrades
   gracefully while config values are empty.
   ============================================================ */
(function () {
  "use strict";
  var C = window.JK_CONFIG || {};
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- seasonal accent + strap (automatic, by date) ---------- */
  var m = new Date().getMonth() + 1; // 1..12
  var season = (m >= 3 && m <= 5) ? "spring" : (m >= 6 && m <= 8) ? "summer" : (m >= 9 && m <= 11) ? "autumn" : "winter";
  document.documentElement.setAttribute("data-season", season);
  var straps = {
    spring: "Spring at the kiln. Seasonal events for adults.",
    summer: "Summer at the kiln. Seasonal events for adults.",
    autumn: "Autumn at the kiln. Seasonal events for adults.",
    winter: "Winter at the kiln. Seasonal events for adults."
  };
  document.querySelectorAll("[data-season-strap]").forEach(function (el) {
    el.textContent = straps[season];
    el.classList.add("has-strap");
  });

  /* ---------- time-limited notices ----------
     Any element with data-until="YYYY-MM-DD" deletes itself the day after
     that date, so a notice can never quietly rot on the site. Extend one by
     changing its date; end it early by deleting the block. ------------- */
  document.querySelectorAll("[data-until]").forEach(function (el) {
    var until = new Date(el.getAttribute("data-until") + "T23:59:59");
    if (!isNaN(until.getTime()) && Date.now() > until.getTime()) el.remove();
  });

  /* ---------- contact wiring ---------- */
  document.querySelectorAll("[data-phone]").forEach(function (el) {
    el.textContent = C.phoneDisplay || el.textContent;
  });
  document.querySelectorAll("[data-tel]").forEach(function (el) {
    el.setAttribute("href", "tel:" + (C.phoneIntl || ""));
  });
  document.querySelectorAll("[data-whatsapp]").forEach(function (el) {
    el.setAttribute("href", C.whatsappUrl || "#");
  });
  document.querySelectorAll("[data-email]").forEach(function (el) {
    el.setAttribute("href", "mailto:" + (C.email || ""));
    if (el.hasAttribute("data-email-text")) el.textContent = C.email || "";
  });
  document.querySelectorAll("[data-instagram]").forEach(function (el) {
    el.setAttribute("href", C.instagramProfile || "#");
  });

  /* ---------- Book buttons deep-link to Baluu when configured ---------- */
  document.querySelectorAll("[data-book]").forEach(function (el) {
    if (C.baluuBookingUrl) {
      el.setAttribute("href", C.baluuBookingUrl);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    } else {
      // fallback: send people to the booking section / What's On page
      var fallback = el.getAttribute("data-book") || "whats-on.html#book";
      el.setAttribute("href", fallback);
    }
  });
  document.querySelectorAll("[data-voucher]").forEach(function (el) {
    if (C.voucherUrl) {
      el.setAttribute("href", C.voucherUrl);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    }
  });

  /* ---------- mobile menu ---------- */
  var menu = document.getElementById("mobile-menu");
  var openBtn = document.getElementById("menu-open");
  var closeBtn = document.getElementById("menu-close");
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (openBtn) openBtn.setAttribute("aria-expanded", String(open));
  }
  if (openBtn) openBtn.addEventListener("click", function () { setMenu(true); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setMenu(false); });
  if (menu) menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  /* ---------- hero crossfade (pausable, reduced-motion aware) ---------- */
  var hero = document.querySelector(".hero__slides");
  if (hero) {
    var slides = hero.querySelectorAll("img");
    var dots = document.querySelectorAll(".hero__dots span");
    var pauseBtn = document.querySelector(".hero__pause");
    var idx = 0, paused = false, timer = null;
    function show(i) {
      slides.forEach(function (s, j) { s.classList.toggle("is-active", i === j); });
      dots.forEach(function (d, j) { d.classList.toggle("is-active", i === j); });
    }
    show(0);
    if (slides.length > 1 && !reduced) {
      timer = setInterval(function () {
        if (!paused) { idx = (idx + 1) % slides.length; show(idx); }
      }, 6000);
    }
    if (pauseBtn) {
      if (slides.length < 2 || reduced) { pauseBtn.style.display = "none"; }
      pauseBtn.addEventListener("click", function () {
        paused = !paused;
        pauseBtn.textContent = paused ? "▶" : "❚❚";
        pauseBtn.setAttribute("aria-label", paused ? "Play photos" : "Pause photos");
        pauseBtn.setAttribute("aria-pressed", String(paused));
      });
    }
  }

  /* ---------- accordion ---------- */
  document.querySelectorAll(".acc__btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".acc__item");
      var open = item.getAttribute("data-open") === "true";
      item.setAttribute("data-open", String(!open));
      btn.setAttribute("aria-expanded", String(!open));
      var icon = btn.querySelector(".acc__icon");
      if (icon) icon.textContent = open ? "+" : "–";
    });
  });

  /* ---------- workshop filter chips ---------- */
  var chips = document.querySelectorAll(".chip[data-filter]");
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        chip.setAttribute("aria-pressed", "true");
        var f = chip.getAttribute("data-filter");
        document.querySelectorAll("[data-cat]").forEach(function (card) {
          var cats = card.getAttribute("data-cat").split(" ");
          card.style.display = (f === "all" || cats.indexOf(f) !== -1) ? "" : "none";
        });
      });
    });
  }

  /* ---------- Baluu booking embed ---------- */
  var embedHost = document.getElementById("booking-embed");
  var embedFallback = document.getElementById("booking-fallback");
  if (embedHost && C.baluuTimetableSlug) {
    /* Baluu's timetable web component: script + custom element */
    var bs = document.createElement("script");
    bs.src = "https://webcomponents.baluu.io/v4/baluu-widgets.umd.js";
    bs.async = true;
    document.head.appendChild(bs);
    var bt = document.createElement("baluu-timetable");
    bt.setAttribute("business-slug", C.baluuTimetableSlug);
    bt.setAttribute("api-url", C.baluuApiUrl || "https://api.bff.baluu.io");
    embedHost.appendChild(bt);
    if (embedFallback) embedFallback.style.display = "none";
  } else if (embedHost && C.baluuEmbedUrl) {
    var iframe = document.createElement("iframe");
    iframe.src = C.baluuEmbedUrl;
    iframe.title = "Book a class at Jo's Kiln";
    iframe.loading = "lazy";
    iframe.allow = "payment";
    embedHost.appendChild(iframe);
    if (embedFallback) embedFallback.style.display = "none";
  }

  /* ---------- forms: Formspree when configured, mailto fallback ---------- */
  document.querySelectorAll("form[data-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = form.querySelector(".form__status");
      var fields = {};
      form.querySelectorAll("input[name], textarea[name]").forEach(function (f) { fields[f.name] = f.value; });
      var kind = form.getAttribute("data-form");
      var subject = kind === "baby" ? "Baby prints enquiry from the website"
        : kind === "newsletter" ? "Newsletter sign-up: please add me to the mailing list"
        : "Message from the Jo's Kiln website";

      if (C.formEndpoint) {
        var btn = form.querySelector("button[type=submit]");
        if (btn) btn.disabled = true;
        fetch(C.formEndpoint, {
          method: "POST",
          headers: { "Accept": "application/json", "Content-Type": "application/json" },
          body: JSON.stringify(Object.assign({ _subject: subject }, fields))
        }).then(function (r) {
          if (r.ok) {
            form.reset();
            if (status) { status.textContent = "Thank you. Your message is on its way to Jo. She replies within a day or two."; status.dataset.state = "ok"; }
          } else { throw new Error("bad status"); }
        }).catch(function () {
          if (status) { status.textContent = "That didn't send. Please WhatsApp Jo instead."; status.dataset.state = "err"; }
        }).finally(function () { if (btn) btn.disabled = false; });
      } else {
        /* no endpoint yet: open the visitor's email app pre-filled */
        var body = kind === "newsletter"
          ? "Hi Jo,\n\nPlease add me to your mailing list so I hear about new classes, events and workshops.\n\nMy email: " + (fields.email || "")
          : Object.keys(fields).map(function (k) { return k + ": " + fields[k]; }).join("\n");
        window.location.href = "mailto:" + (C.email || "") +
          "?subject=" + encodeURIComponent(subject) +
          "&body=" + encodeURIComponent(body);
        if (status) { status.textContent = "Your email app should open with the message ready to send."; status.dataset.state = "ok"; }
      }
    });
  });

  /* ---------- Google Maps embed ---------- */
  var mapHost = document.getElementById("map-embed");
  if (mapHost) {
    var mf = document.createElement("iframe");
    mf.src = "https://www.google.com/maps?q=" + encodeURIComponent(C.mapQuery || "Jo's Kiln Westbourne") + "&output=embed";
    mf.title = "Map showing Jo's Kiln, 79 Poole Road, Westbourne";
    mf.loading = "lazy";
    mf.referrerPolicy = "no-referrer-when-downgrade";
    mapHost.appendChild(mf);
  }
  document.querySelectorAll("[data-maps-link]").forEach(function (el) {
    el.setAttribute("href", C.mapsPlaceUrl || ("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(C.mapQuery || "")));
  });

  /* ---------- crossfading gallery tiles ---------- */
  function startFade(tf) {
    var slides = tf.querySelectorAll("img");
    if (slides.length < 2 || reduced) return;
    var idx = 0;
    setInterval(function () {
      slides[idx].classList.remove("is-active");
      idx = (idx + 1) % slides.length;
      slides[idx].classList.add("is-active");
    }, 4500);
  }
  document.querySelectorAll(".tile-fade").forEach(startFade);

  /* ---------- Jo's own galleries (kept from /admin) ----------
     If Jo has saved a gallery in the admin page, its tiles replace
     the hand-picked ones baked into the HTML. Grids she has not
     touched fall through to the Instagram feed (when wired) and
     then to the baked-in photos. Nothing here can break the page:
     any failure just leaves the HTML as it is. */
  function buildTile(t) {
    var fig = document.createElement("figure");
    var caption = t.caption || "";
    var alt = t.alt || caption || "A piece from the studio";
    if (t.type === "video") {
      var v = document.createElement("video");
      v.src = t.src;
      if (t.poster) v.poster = t.poster;
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
      v.preload = "metadata";
      v.setAttribute("aria-label", alt);
      if (reduced) { v.setAttribute("controls", ""); }
      else { v.autoplay = true; v.setAttribute("autoplay", ""); }
      fig.appendChild(v);
    } else if (t.type === "pair" && t.src2) {
      var wrap = document.createElement("div");
      wrap.className = "tile-fade";
      [t.src, t.src2].forEach(function (s, i) {
        var im = document.createElement("img");
        im.src = s; im.alt = i === 0 ? alt : ""; im.loading = "lazy";
        if (i === 0) im.className = "is-active";
        wrap.appendChild(im);
      });
      fig.appendChild(wrap);
      startFade(wrap);
    } else {
      var img = document.createElement("img");
      img.src = t.src; img.alt = alt; img.loading = "lazy";
      if (t.nocrop) img.className = "no-crop";
      fig.appendChild(img);
    }
    if (caption) {
      var fc = document.createElement("figcaption");
      fc.textContent = caption;
      fig.appendChild(fc);
    }
    return fig;
  }
  /* ---------- galleries: Jo's saved photos + Instagram ----------
     Pages with [data-gallery] show Jo's own saved photos.
     The homepage's top grid [data-ig-grid] shows her newest Instagram
     posts, with Jo's saved "fresh" photos in the picks strip below.
     If Instagram fails or is empty, the top grid shows Jo's saved photos
     instead and the picks strip stays hidden, so nothing ever repeats.
     Any failure leaves the photos baked into the HTML. */
  var IG_BADGE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.6" cy="6.4" r="1.3" fill="currentColor" stroke="none"/></svg>';
  function igTile(p) {
    var url = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) ||
      (p.mediaType === "VIDEO" ? p.thumbnailUrl : p.mediaUrl) || p.thumbnailUrl;
    if (!url) return null;
    var text = p.prunedCaption || p.caption || "";
    var fig = document.createElement("figure");
    var a = document.createElement("a");
    a.href = p.permalink || C.instagramProfile; a.target = "_blank"; a.rel = "noopener"; a.className = "ig-link";
    var img = document.createElement("img");
    img.src = url; img.alt = text.slice(0, 100) || "A new piece from the studio"; img.loading = "lazy";
    a.appendChild(img);
    var b = document.createElement("span"); b.className = "ig-badge"; b.innerHTML = IG_BADGE;
    a.appendChild(b);
    fig.appendChild(a);
    var first = text.split("\n")[0].trim();
    if (first) {
      var cap = document.createElement("figcaption");
      cap.textContent = first.length > 70 ? first.slice(0, 67).replace(/\s+\S*$/, "") + "…" : first;
      fig.appendChild(cap);
    }
    return fig;
  }
  function fillTiles(grid, tiles) {
    grid.innerHTML = "";
    tiles.forEach(function (t) { grid.appendChild(buildTile(t)); });
  }
  function joNote(grid) {
    var note = grid.parentElement && grid.parentElement.querySelector(".auto-note");
    if (note) note.textContent = "Jo keeps this gallery up to date herself, fresh from the studio";
  }
  /* Jo's notices: each tile in her "notices" gallery becomes a card.
     The words before the first full stop are the title, the rest the
     details, and the button opens WhatsApp with the title filled in. */
  /* a link Jo pastes into a notice (her Baluu booking page) is taken out
     of the words and becomes the button instead */
  function noticeLink(text) {
    var m = (text || "").match(/https?:\/\/[^\s]+/);
    return m ? m[0].replace(/[.,;)]+$/, "") : "";
  }
  function splitNotice(text) {
    text = (text || "").replace(/https?:\/\/[^\s]+/g, "").replace(/\s+/g, " ").trim();
    var m = text.match(/^([^.!?]{2,70}[.!?])\s+([\s\S]+)$/);
    if (m) return { title: m[1].replace(/\.$/, ""), body: m[2] };
    if (text.length <= 70) return { title: text.replace(/\.$/, ""), body: "" };
    return { title: "", body: text };
  }
  function noticeSlug(n, i, used) {
    var base = "n-" + ((n.title || n.body).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || String(i + 1));
    var s = base, k = 2;
    while (used[s]) s = base + "-" + (k++);
    used[s] = true;
    return s;
  }
  /* Several photos can make one notice: a photo with no words, or the
     same words as the notice before it, joins that notice (unless it is
     marked start, the first photo of a batch Jo picked together). */
  function groupNotices(tiles) {
    var groups = [];
    tiles.forEach(function (t) {
      var cap = (t.caption || "").trim();
      var last = groups[groups.length - 1];
      var src = t.type === "video" ? t.poster : t.src;
      if (last && !t.start && (!cap || cap === last.caption)) {
        if (src) last.srcs.push(src);
      } else {
        groups.push({ caption: cap, alt: t.alt, srcs: src ? [src] : [] });
      }
    });
    return groups;
  }
  function noticeCard(t, id, linkTo) {
    var n = splitNotice(t.caption);
    var card = document.createElement(linkTo ? "a" : "article"); card.className = "ncard";
    if (linkTo) { card.href = linkTo + "#" + id; card.classList.add("ncard--link"); }
    else card.id = id;
    if (t.srcs.length) {
      var media = document.createElement("div"); media.className = "ncard__media";
      t.srcs.forEach(function (s, i) {
        var img = document.createElement("img");
        img.src = s; img.alt = i ? "" : (t.alt || n.title || "From the studio"); img.loading = "lazy";
        if (i === 0) img.className = "is-on";
        media.appendChild(img);
      });
      if (t.srcs.length > 1) {
        var dots = document.createElement("div"); dots.className = "ncard__dots";
        t.srcs.forEach(function (s, i) { var d = document.createElement("i"); if (i === 0) d.className = "is-on"; dots.appendChild(d); });
        media.appendChild(dots);
        if (!reduced) {
          var k = 0, ims = media.querySelectorAll("img"), ds = dots.querySelectorAll("i");
          setInterval(function () {
            ims[k].classList.remove("is-on"); ds[k].classList.remove("is-on");
            k = (k + 1) % ims.length;
            ims[k].classList.add("is-on"); ds[k].classList.add("is-on");
          }, 3500);
        }
      }
      card.appendChild(media);
    }
    var b = document.createElement("div"); b.className = "ncard__body";
    if (n.title) { var h = document.createElement("h3"); h.textContent = n.title; b.appendChild(h); }
    if (n.body) { var p = document.createElement("p"); p.textContent = n.body; b.appendChild(p); }
    if (linkTo) {
      var more = document.createElement("span"); more.className = "btn btn--primary ncard__btn";
      more.textContent = "Find out more"; b.appendChild(more);
    } else if (noticeLink(t.caption)) {
      var url = noticeLink(t.caption);
      var go = document.createElement("a"); go.className = "btn btn--primary ncard__btn";
      go.href = url;
      if (/baluu/i.test(url)) go.textContent = "Book now";
      else { go.textContent = "Find out more"; go.target = "_blank"; go.rel = "noopener"; }
      b.appendChild(go);
    } else {
      var a = document.createElement("a"); a.className = "btn btn--wa ncard__btn";
      var ask = "Hi Jo, I'd like to ask about " + (n.title || "your notice on the website");
      a.href = (C.whatsappUrl || "https://wa.me/447917413699") + "?text=" + encodeURIComponent(ask);
      a.target = "_blank"; a.rel = "noopener"; a.textContent = "Ask Jo about this";
      b.appendChild(a);
    }
    card.appendChild(b);
    return card;
  }
  var noticeGrids = document.querySelectorAll("[data-notices]");
  var igGrid = document.querySelector("[data-ig-grid]");
  var picksGrid = document.querySelector("[data-picks]");
  var joGrids = document.querySelectorAll("[data-gallery]");
  if (igGrid || joGrids.length || noticeGrids.length) {
    var getManifest = fetch("/api/gallery-list", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) { return d && !d.empty && d.galleries ? d.galleries : null; })
      .catch(function () { return null; });
    var getFeed = (igGrid && C.instagramFeedUrl)
      ? fetch(C.instagramFeedUrl).then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) { return (d && (d.posts || d.media)) || []; })
          .catch(function () { return []; })
      : Promise.resolve([]);
    Promise.all([getManifest, getFeed]).then(function (res) {
      var galleries = res[0], posts = res[1];
      var notes = galleries && galleries.notices && galleries.notices.tiles || [];
      noticeGrids.forEach(function (grid) {
        var max = parseInt(grid.getAttribute("data-notices"), 10) || 60;
        var groups = groupNotices(notes);
        if (!groups.length) return;
        var linkTo = grid.getAttribute("data-notices-link");
        var used = {};
        var ids = groups.map(function (g, i) { return noticeSlug(splitNotice(g.caption), i, used); });
        var shown = groups.slice(0, max);
        grid.innerHTML = "";
        /* the row sizes itself: one notice is a wide banner, two are halves,
           three or more sit three across (four as two by two) */
        var n = shown.length;
        grid.classList.add("notices--" + (n === 1 ? 1 : (n === 2 || n === 4) ? 2 : 3));
        shown.forEach(function (g, i) { grid.appendChild(noticeCard(g, ids[i], linkTo)); });
        var sec = grid.closest("section");
        if (sec) sec.hidden = false;
        /* arriving from a home page card: the notice was drawn after the
           page loaded, so scroll to it by hand and give it a glow */
        if (!linkTo && location.hash) {
          var target = document.getElementById(location.hash.slice(1));
          if (target && target.classList.contains("ncard")) {
            setTimeout(function () {
              target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
              target.classList.add("ncard--here");
            }, 150);
          }
        }
      });
      joGrids.forEach(function (grid) {
        var g = galleries && galleries[grid.getAttribute("data-gallery")];
        if (g && g.tiles && g.tiles.length) { fillTiles(grid, g.tiles); joNote(grid); }
      });
      if (!igGrid) return;
      var fresh = galleries && galleries[igGrid.getAttribute("data-fallback")];
      var freshTiles = fresh && fresh.tiles && fresh.tiles.length ? fresh.tiles : null;
      var max = parseInt(igGrid.getAttribute("data-ig-grid"), 10) || 6;
      var igTiles = posts.slice(0, max).map(igTile).filter(Boolean);
      if (igTiles.length) {
        igGrid.innerHTML = "";
        igTiles.forEach(function (t) { igGrid.appendChild(t); });
        if (picksGrid && freshTiles) {
          fillTiles(picksGrid, freshTiles);
          var sec = picksGrid.closest("section");
          if (sec) sec.hidden = false;
        }
      } else if (freshTiles) {
        fillTiles(igGrid, freshTiles);
        joNote(igGrid);
      }
    });
  }

  /* ---------- looping gallery video: stop for reduced-motion visitors ---------- */
  if (reduced) {
    document.querySelectorAll("video[autoplay]").forEach(function (v) {
      v.removeAttribute("autoplay"); v.pause(); v.setAttribute("controls", "");
    });
  }

  /* ---------- reveal on scroll ---------- */
  if (!reduced && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }
})();
