/* David Bismuth — comportements du site (aucune dépendance). */
(function () {
  "use strict";

  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var play = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); };

  /* ---------- Échelle 1920 calculée sans la barre de défilement (comme Readymag) ---------- */

  // Échelle calculée sur la largeur totale de la fenêtre : la barre de défilement (présente sur
  // certaines pages, absente sur l'accueil) ne change ni la taille ni la place du texte de l'en-tête
  var setScale = function () {
    if (window.innerWidth >= 768) root.style.setProperty("--u", window.innerWidth / 1920 + "px");
    else root.style.removeProperty("--u");
  };
  setScale();
  window.addEventListener("resize", setScale);

  /* ---------- Un clic sur un projet mène à sa page ; « ← all projects » ramène exactement
     là où l'on était (position dans /projects/, ou écran de l'accueil) ---------- */

  var readSession = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var writeSession = function (k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} };
  var returnState = null;
  try { returnState = JSON.parse(readSession("db-return") || "null"); } catch (e) {}
  // État à restaurer sur cette page-ci (posé par le lien de retour d'une page projet)
  var restoreHere = readSession("db-restore") === "1" && returnState && returnState.path === location.pathname ? returnState : null;
  writeSession("db-restore", null);
  window.addEventListener("pageshow", function (e) { if (e.persisted) writeSession("db-restore", null); });
  var goToProject = function (url, state) {
    state.path = location.pathname;
    writeSession("db-return", JSON.stringify(state));
    writeSession("db-autoplay", "1"); // le film démarre à l'arrivée
    location.href = url;
  };
  var slideIndexOf = function (el) { return Array.prototype.indexOf.call(document.querySelectorAll(".slide"), el); };
  if (restoreHere && typeof restoreHere.y === "number") {
    requestAnimationFrame(function () { window.scrollTo(0, restoreHere.y); });
  }

  /* ---------- Aperçus vidéo : lecture seulement quand ils sont à l'écran ----------
     Ils jouent même avec « Réduire les animations » : ce sont des films, le contenu du site. */

  var previews = Array.prototype.slice.call(document.querySelectorAll("video[data-preview]"));
  if (previews.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        v._seen = e.isIntersecting;
        if (e.isIntersecting) {
          if (v.preload !== "auto") v.preload = "auto";
          play(v);
        } else {
          v.pause();
        }
      });
    }, { rootMargin: "200px 0px" });
    previews.forEach(function (v) {
      v.muted = true; // requis pour l'autoplay
      // Relance dès que les images arrivent, si le premier play() est parti trop tôt
      v.addEventListener("canplay", function () { if (v._seen && v.paused) play(v); });
      io.observe(v);
    });
    // Garde-fou : un aperçu visible resté à l'arrêt (réseau lent, décodeur occupé) est relancé
    setInterval(function () {
      if (document.hidden) return;
      previews.forEach(function (v) {
        if (v._seen && v.paused && !(v.closest("dialog") || {}).open) play(v);
      });
    }, 2000);
  }

  /* ---------- Adresse mail assemblée ici, absente du code HTML : les robots collecteurs de spam
     ne la trouvent pas. Sans JavaScript, le lien mène à la page About. ---------- */

  var mailAddr = "";
  // Objet du mail pré-rempli : le projet sur une page projet, sinon une demande générale
  var head = document.querySelector(".project-head h1"), headSub = document.querySelector(".project-sub");
  var subject = (head ? head.textContent + (headSub ? " · " + headSub.textContent : "") + " — " : "Project inquiry — ") + "via david-bismuth.com";
  var mailto = function () { return "mailto:" + mailAddr + "?subject=" + encodeURIComponent(subject); };
  document.querySelectorAll("[data-mail]").forEach(function (el) {
    mailAddr = el.dataset.mail.split("|").join("@");
    if (el.tagName === "A") el.href = mailto();
    else el.textContent = mailAddr; // adresse affichée en clair (page About)
  });
  // Copier l'adresse : pour ceux qui n'ont pas de logiciel de mail (Gmail dans le navigateur…)
  var copyMail = function (b, textEl) {
    var label = b.textContent;
    b.addEventListener("click", function () {
      var done = function () {
        b.textContent = b.dataset.done;
        setTimeout(function () { b.textContent = label; }, 1600);
      };
      var selectIt = function () { if (textEl) window.getSelection().selectAllChildren(textEl); };
      if (navigator.clipboard) navigator.clipboard.writeText(mailAddr).then(done, selectIt);
      else selectIt();
    });
  };
  document.querySelectorAll(".mail-copy").forEach(function (b) {
    b.hidden = false;
    copyMail(b, document.querySelector(".mail-text"));
  });

  /* ---------- « get in touch » ouvre un petit panneau, sur toutes les pages : adresse en clair,
     copier, téléphone, écrire. Sans JavaScript, le lien mène à la page About. ---------- */

  var ctas = Array.prototype.slice.call(document.querySelectorAll(".site-contact .cta, .project-cta a"));
  if (ctas.length && mailAddr) {
    var panel = document.createElement("div");
    panel.className = "contact-panel";
    panel.id = "contact-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Contact");
    panel.hidden = true;
    panel.innerHTML =
      '<p class="cp-mail"><span class="cp-addr"></span> <button class="ul cp-copy" type="button" data-done="copied">copy</button></p>' +
      '<p><a class="ul" href="tel:+33687504813">+33 6 87 50 48 13</a></p>' +
      '<p><a class="ul cp-write" href="">write an email →</a></p>' +
      '<button class="cp-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>';
    panel.querySelector(".cp-addr").textContent = mailAddr;
    panel.querySelector(".cp-write").href = mailto();
    copyMail(panel.querySelector(".cp-copy"), panel.querySelector(".cp-addr"));
    document.body.appendChild(panel);
    var opener = null;
    var closePanel = function () {
      if (panel.hidden) return;
      panel.hidden = true;
      ctas.forEach(function (c) { c.setAttribute("aria-expanded", "false"); });
      if (opener) opener.focus({ preventScroll: true });
    };
    ctas.forEach(function (c) {
      c.setAttribute("aria-controls", "contact-panel");
      c.setAttribute("aria-expanded", "false");
      c.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (!panel.hidden) { closePanel(); return; }
        opener = c;
        // le panneau s'ouvre au-dessus du lien cliqué (barre du bas ou fin de page projet)
        var r = c.getBoundingClientRect();
        panel.classList.toggle("is-inline", !c.closest(".site-contact"));
        panel.style.left = Math.max(16, Math.min(r.left, innerWidth - 16 - 320)) + "px";
        panel.style.bottom = (innerHeight - r.top + 12) + "px";
        panel.hidden = false;
        c.setAttribute("aria-expanded", "true");
        panel.querySelector(".cp-copy").focus({ preventScroll: true });
      });
    });
    panel.querySelector(".cp-close").addEventListener("click", closePanel);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePanel(); });
    document.addEventListener("pointerdown", function (e) {
      if (!panel.hidden && !panel.contains(e.target) && ctas.indexOf(e.target.closest("a")) === -1) closePanel();
    });
    window.addEventListener("scroll", function () { if (panel.classList.contains("is-inline")) closePanel(); }, { passive: true });
  }

  /* ---------- Lecteur Bandcamp : l'iframe (et ses cookies) n'arrive qu'au clic ---------- */

  document.querySelectorAll(".bc-facade").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = b.dataset.embed;
      f.title = b.dataset.title;
      f.setAttribute("seamless", "");
      f.allow = "autoplay";
      b.replaceWith(f);
    });
  });

  /* ---------- Premier geste : relance les vidéos que le navigateur a refusé de lancer seul
     (ex. mode économie d'énergie de l'iPhone, qui bloque la lecture automatique) ---------- */

  var unlock = function () {
    document.querySelectorAll(".slide.is-active video, video[data-preview]").forEach(function (v) {
      var r = v.getBoundingClientRect();
      if (v.paused && r.bottom > 0 && r.top < innerHeight) play(v);
    });
  };
  ["touchstart", "pointerdown", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, unlock, { passive: true, once: true });
  });

  /* ---------- Son au survol : « sound on » fait entendre la musique du film survolé ---------- */

  var soundBtn = document.querySelector(".sound-toggle");
  var sliderApi = null;
  var soundOn = false;
  // Les fondus passent par Web Audio : une rampe de gain continue, comme un fader.
  // (Changer « volume » par petites marches produisait un léger crépitement.)
  var audioCtxNode = null, gains = new WeakMap(), muteTimers = new WeakMap();
  var audioCtx = function () {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!audioCtxNode && C) audioCtxNode = new C();
    if (audioCtxNode && audioCtxNode.state === "suspended") audioCtxNode.resume();
    return audioCtxNode;
  };
  // Le moteur audio ne démarre qu'après un geste : le premier clic ou la première touche le réveille
  ["pointerdown", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, function () { if (audioCtxNode && audioCtxNode.state === "suspended") audioCtxNode.resume(); }, { passive: true });
  });
  // Tous les films passent par un même analyseur avant les enceintes : le fond « écoute » la musique
  var analyser = null;
  var busOf = function () {
    if (!analyser) {
      analyser = audioCtxNode.createAnalyser();
      analyser.fftSize = 2048;
      analyser.connect(audioCtxNode.destination);
    }
    return analyser;
  };
  var gainOf = function (v) {
    var g = gains.get(v);
    if (!g && audioCtx()) {
      try {
        g = audioCtxNode.createGain();
        g.gain.value = 0;
        audioCtxNode.createMediaElementSource(v).connect(g);
        g.connect(busOf());
        gains.set(v, g);
      } catch (e) { g = null; }
    }
    return g;
  };
  var fadeTo = function (v, target, ms) {
    var g = gainOf(v);
    clearTimeout(muteTimers.get(v));
    if (target > 0) {
      v.volume = 1;
      if (v.muted) v.muted = false;
      if (v.paused) play(v);
    }
    if (!g) { v.volume = target; if (target === 0) v.muted = true; return; }
    var t = audioCtxNode.currentTime, p = g.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    // courbe douce : la rampe linéaire de gain sonne naturelle sur ces durées
    p.linearRampToValueAtTime(target, t + ms / 1000);
    if (target === 0) {
      muteTimers.set(v, setTimeout(function () { v.muted = true; }, ms + 60));
    }
  };
  var setSound = function (on) {
    soundOn = on;
    if (!soundBtn) return;
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.querySelector(".sound-state").textContent = on ? "sound on" : "sound off";
    if (!on) previews.forEach(function (v) { if (!v.muted) fadeTo(v, 0, 200); });
    if (sliderApi) sliderApi.sound(on);
  };
  var hearIn = function (v) {
    if (!soundOn || !v) return;
    fadeTo(v, 1, 350);
    // Si le navigateur refuse le son sans clic, on repasse en muet sans bloquer la vidéo
    setTimeout(function () {
      if (v.paused && !v.muted) { v.muted = true; play(v); setSound(false); }
    }, 120);
  };
  var hearOut = function (v) { if (v && !v.muted) fadeTo(v, 0, 300); };
  // Les autres lecteurs (plein écran, pages projet, musiques) passent aussi par l'analyseur,
  // pour que la ligne sonore bouge avec eux. Seulement si le moteur audio tourne déjà :
  // sinon le lecteur deviendrait muet.
  var waveOn = window.matchMedia("(hover: hover) and (min-width: 768px)").matches;
  var routed = new WeakSet();
  document.addEventListener("playing", function (e) {
    var el = e.target;
    if (!waveOn || !(el instanceof HTMLMediaElement) || el.muted || gains.has(el) || routed.has(el)) return;
    // plein écran : la ligne est cachée sous le fond du lecteur, inutile de router
    if (el.hasAttribute("data-preview") || el.closest(".slide") || el.closest("dialog")) return;
    var ctx = audioCtx();
    if (!ctx) return;
    var route = function () {
      if (routed.has(el) || ctx.state !== "running") return;
      try { ctx.createMediaElementSource(el).connect(busOf()); routed.add(el); } catch (err) {}
    };
    if (ctx.state === "running") route(); else ctx.resume().then(route, function () {});
  }, true);
  if (soundBtn) {
    soundBtn.addEventListener("click", function () {
      audioCtx();
      setSound(!soundOn);
      store.set("db-sound", soundOn ? "1" : "0");
    });
    if (store.get("db-sound") === "1") setSound(true);
  }

  /* ---------- Fond vivant : un grain de pellicule très léger, et une ligne qui vibre avec la musique ----------
     Le grain est dans le fond gris (pas sur l'accueil, où les films couvrent tout l'écran).
     La ligne est en bas à droite, sur la ligne des contacts : presque immobile en silence,
     elle vibre avec la musique entendue (survol en « sound on », plein écran, lecteur audio)
     et quand on fait défiler la page, comme une corde qu'on pince. */

  (function () {
    if (!document.body.classList.contains("page-home")) {
      // Grain : une tuile de bruit fabriquée une fois, déplacée par à-coups (comme une pellicule)
      var tile = document.createElement("canvas");
      tile.width = tile.height = 180;
      var tc = tile.getContext("2d"), img = tc.createImageData(180, 180);
      for (var i = 0; i < img.data.length; i += 4) {
        var g = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
      tc.putImageData(img, 0, 0);
      var grain = document.createElement("div");
      grain.className = "bg-grain";
      grain.setAttribute("aria-hidden", "true");
      grain.style.backgroundImage = "url(" + tile.toDataURL("image/png") + ")";
      document.body.prepend(grain);
    }

    // Ligne sonore : sur ordinateur seulement (sur téléphone ou fenêtre étroite, elle recouvrirait les contacts)
    if (!waveOn) return;
    var wave = document.createElement("canvas");
    wave.className = "sound-wave";
    wave.setAttribute("aria-hidden", "true");
    document.body.appendChild(wave);
    var wc = wave.getContext("2d"), W = 0, H = 0, dpr = 1;
    var sizeWave = function () {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var r = wave.getBoundingClientRect();
      W = r.width; H = r.height;
      wave.width = W * dpr; wave.height = H * dpr;
    };
    sizeWave();
    window.addEventListener("resize", sizeWave);
    // Une corde qui vibre : chaque bande de fréquences (des graves aux aigus) fait vibrer
    // un mode de la corde (1 ventre pour les graves, jusqu'à 7 pour les aigus)
    var BANDS = [[30, 120], [120, 300], [300, 700], [700, 1500], [1500, 3500], [3500, 8000], [8000, 14000]];
    var amps = new Float32Array(BANDS.length), freq = null;
    // Défilement : chaque coup de molette pince la corde, qui retombe d'elle-même
    var pluck = 0;
    window.addEventListener("wheel", function (e) {
      pluck = Math.min(1, pluck + Math.min(0.35, Math.abs(e.deltaY) / 400));
    }, { passive: true });
    var t0 = performance.now();
    var drawWave = function (now) {
      requestAnimationFrame(drawWave);
      if (document.hidden) return;
      if (analyser) {
        if (!freq) freq = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freq);
        var hz = audioCtxNode.sampleRate / analyser.fftSize;
        BANDS.forEach(function (bd, n) {
          var lo = Math.floor(bd[0] / hz), hi = Math.ceil(bd[1] / hz), sum = 0;
          for (var f = lo; f < hi; f++) sum += freq[f];
          var target = Math.pow(sum / (hi - lo) / 255, 1.6);
          // attaque rapide, relâchement plus lent, comme un VU-mètre
          amps[n] += (target - amps[n]) * (target > amps[n] ? 0.35 : 0.08);
        });
      } else {
        for (var j = 0; j < amps.length; j++) amps[j] *= 0.92; // retour au calme
      }
      var t = (now - t0) / 1000, mid = H / 2, steps = 120;
      wc.setTransform(dpr, 0, 0, dpr, 0, 0);
      wc.clearRect(0, 0, W, H);
      wc.beginPath();
      var energy = 0;
      for (var n = 0; n < amps.length; n++) energy = Math.max(energy, amps[n]);
      pluck *= 0.955;
      energy = Math.max(energy, pluck * 0.6);
      for (var i = 0; i <= steps; i++) {
        var u = i / steps, y = 0;
        // légère ondulation permanente, même en silence : deux vagues lentes qui se croisent
        y += Math.sin(Math.PI * u) * (Math.sin(3 * Math.PI * u - t * 1.1) * 0.1 + Math.sin(1.4 * Math.PI * u + t * 0.6) * 0.07);
        // corde pincée par le défilement : les deux premiers modes, qui s'amortissent
        y += pluck * (Math.sin(Math.PI * u) * Math.sin(t * 9) * 0.8 + Math.sin(2 * Math.PI * u) * Math.sin(t * 14 + 1) * 0.35);
        for (var m = 0; m < amps.length; m++) {
          // mode m+1 de la corde, qui oscille sur place à sa propre vitesse
          y += amps[m] * Math.sin((m + 1) * Math.PI * u) * Math.sin(t * (5 + m * 3.1) + m) * (m ? 0.55 : 0.9);
        }
        var py = mid + Math.max(-1, Math.min(1, y)) * H * 0.46;
        if (i) wc.lineTo(u * W, py); else wc.moveTo(u * W, py);
      }
      wc.strokeStyle = "rgba(255, 255, 255, " + (0.6 + Math.min(0.4, energy)) + ")";
      wc.lineWidth = 1.5;
      wc.lineJoin = "round";
      wc.stroke();
    };
    requestAnimationFrame(drawWave);
  })();

  /* ---------- Lecture plein écran des films (media/*-full.mp4) ---------- */

  var lb = document.querySelector(".lightbox");
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".tile[data-film], .slide[data-film]"));
  var openFilm = null;
  if (lb) {
    var frame = lb.querySelector(".lb-frame");
    var caption = lb.querySelector(".lb-caption");
    var titleBox = lb.querySelector(".lb-title");
    var roleBox = lb.querySelector(".lb-role");
    var countBox = lb.querySelector(".lb-count");
    var lastTile = null;
    var index = 0;
    var pad = function (n) { return String(n).padStart(2, "0"); };

    // Fond « ambiant » : le film, réduit et très flouté, derrière le lecteur
    var ambient = document.createElement("canvas");
    ambient.className = "lb-ambient";
    ambient.width = 48;
    ambient.height = 27;
    ambient.setAttribute("aria-hidden", "true");
    lb.insertBefore(ambient, lb.firstChild);
    var actx = ambient.getContext("2d");
    var ambientTimer = 0;
    var paintAmbient = function () {
      var v = frame.querySelector("video");
      if (!v || v.readyState < 2) return;
      try {
        actx.drawImage(v, 0, 0, ambient.width, ambient.height);
        ambient.classList.add("is-on");
      } catch (e) { /* image non lisible : on garde le gris */ }
    };

    var show = function (i) {
      index = (i + tiles.length) % tiles.length;
      var tile = tiles[index];
      lastTile = tile;
      frame.textContent = "";
      ambient.classList.remove("is-on");
      frame.classList.toggle("is-portrait", tile.hasAttribute("data-portrait"));
      var media = document.createElement("video");
      media.src = tile.dataset.film;
      media.controls = true;
      media.autoplay = true;
      media.playsInline = true;
      var poster = tile.querySelector("video");
      if (poster && poster.poster) media.poster = poster.poster;
      media.title = tile.getAttribute("aria-label") || "Film";
      // Le cadre prend la forme exacte du film (pas de bandes noires, ex. Uniqlo en 1,9:1)
      frame.style.aspectRatio = "";
      media.addEventListener("loadedmetadata", function () {
        if (media.videoWidth && media.videoHeight > 0 && media.videoWidth >= media.videoHeight) {
          frame.style.aspectRatio = media.videoWidth + " / " + media.videoHeight;
        }
      });
      frame.appendChild(media);
      titleBox.textContent = tile.getAttribute("aria-label") || "";
      roleBox.textContent = tile.dataset.role || "";
      caption.textContent = tile.dataset.credit || "";
      // Lien vers la page du projet (si elle existe)
      var pageLink = lb.querySelector(".lb-page");
      if (!pageLink) {
        pageLink = document.createElement("a");
        pageLink.className = "lb-page ul";
        pageLink.textContent = "project page →";
        lb.querySelector(".lb-foot").appendChild(pageLink);
      }
      pageLink.hidden = !tile.dataset.page;
      if (tile.dataset.page) pageLink.href = tile.dataset.page;
      countBox.textContent = tiles.length > 1 ? pad(index + 1) + " / " + pad(tiles.length) : "";
      lb.classList.toggle("is-single", tiles.length < 2);
      // Showreel : le nom du film en cours s'affiche au fil de la lecture
      if (tile.dataset.chapters) {
        var chapters = JSON.parse(tile.dataset.chapters);
        roleBox.textContent = chapters[0][1];
        media.addEventListener("timeupdate", function () {
          var name = "";
          chapters.forEach(function (c) { if (media.currentTime >= c[0]) name = c[1]; });
          if (roleBox.textContent !== name) roleBox.textContent = name;
        });
      }
    };

    var open = function (tile) {
      show(tiles.indexOf(tile));
      if (!lb.open) lb.showModal();
      root.style.overflow = "hidden";
      clearInterval(ambientTimer);
      ambientTimer = setInterval(paintAmbient, 140);
      // Un seul son à la fois : toutes les autres vidéos et le lecteur audio se mettent en pause
      document.querySelectorAll("video").forEach(function (v) { if (!lb.contains(v)) { v.muted = true; v.pause(); } });
      document.querySelectorAll("audio").forEach(function (a) { a.pause(); });
    };
    openFilm = open;

    var close = function () { if (lb.open) lb.close(); };

    lb.addEventListener("close", function () {
      clearInterval(ambientTimer);
      ambient.classList.remove("is-on");
      frame.textContent = ""; // coupe le son immédiatement
      root.style.overflow = "";
      // Le focus revient là où l'on était (sur l'accueil : le bouton « watch with sound »)
      var back = lastTile && (lastTile.querySelector(".st-play") || lastTile);
      if (back && back.offsetParent) back.focus({ preventScroll: true });
      previews.forEach(function (v) {
        var r = v.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) play(v);
      });
      if (sliderApi) sliderApi.resume();
    });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", function () { show(index - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { show(index + 1); });
    lb.addEventListener("keydown", function (e) {
      if (e.target.tagName === "VIDEO") return; // les flèches servent alors à avancer dans le film
      if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
    });
    // Un clic hors du film ferme la lecture
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target === ambient) close(); });

    // Liens texte « ▶ watch… » : data-play = rang de la tuile à ouvrir
    document.querySelectorAll("[data-play]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        var tile = tiles[+link.dataset.play];
        if (!tile || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        open(tile);
      });
    });

    tiles.forEach(function (tile) {
      tile.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // ouvrir dans un onglet reste possible
        e.preventDefault();
        if (tile.dataset.page) goToProject(new URL(tile.dataset.page, location.href).href, { y: window.scrollY, slide: slideIndexOf(tile) });
        else open(tile);
      });
      var v = tile.querySelector("video[data-preview]");
      tile.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hearIn(v); });
      tile.addEventListener("pointerleave", function () { hearOut(v); });
    });
  }

  /* ---------- Accueil : un projet par écran ; l'écran remonte comme un rideau ---------- */

  var slider = document.querySelector(".slider");
  if (slider) {
    var slides = Array.prototype.slice.call(slider.querySelectorAll(".slide"));
    var curSlide = 0, busy = false;
    // Lecteurs d'écran : chaque écran est une diapositive nommée (aria-label = le projet)
    slides.forEach(function (sl) { sl.setAttribute("role", "group"); sl.setAttribute("aria-roledescription", "slide"); });
    var pad2 = function (n) { return String(n).padStart(2, "0"); };
    var nowEl = slider.querySelector(".sc-now");
    slider.querySelector(".sc-total").textContent = pad2(slides.length);
    var vidOf = function (sl) { return sl.querySelector("video"); };
    // L'accueil lit des boucles dédiées (media/<projet>-home.mp4 : 20 s, 1280 px, 1,5 à 4,5 Mo) :
    // le film complet est réservé au plein écran. Sur téléphone, les aperçus encore plus légers
    // (moins de 1,3 Mo) ; Margiela garde sa boucle (aperçu au cadrage différent).
    var isPhone = window.matchMedia("(max-width: 767px)").matches;
    var loadSlide = function (sl, pre) {
      var v = vidOf(sl);
      // déjà chargé : on passe juste au chargement complet quand l'écran devient proche
      if (v.getAttribute("src")) { if (pre !== "metadata") v.preload = "auto"; return v; }
      var src = v.dataset.src;
      if (isPhone && src.indexOf("margiela") === -1) src = src.replace(/-home\.mp4$/, ".mp4");
      v.preload = pre || "auto";
      v.src = src;
      return v;
    };
    // Les écrans éloignés rendent leur lecteur : le navigateur limite le nombre de vidéos
    // ouvertes en même temps, et au-delà certaines ne démarrent plus
    var unloadFar = function (i) {
      var n = slides.length;
      slides.forEach(function (sl, j) {
        var d = Math.min((j - i + n) % n, (i - j + n) % n);
        var v = vidOf(sl);
        // (l'écran qui sort pendant le rideau est encore « is-active » : il garde son film)
        if (d > 1 && v.getAttribute("src") && !sl.classList.contains("is-active")) {
          v.pause();
          v.removeAttribute("src");
          v.load();
        }
      });
    };
    var EASE = "cubic-bezier(0.76, 0, 0.24, 1)", OUT = "cubic-bezier(0.22, 1, 0.36, 1)", DUR = 1100;
    var titleIn = function (sl, delay) {
      sl.querySelectorAll(".slide-title span").forEach(function (sp, i) {
        sp.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }],
          { duration: 900, delay: delay + i * 90, easing: OUT, fill: "backwards" });
      });
    };
    var activate = function (sl) {
      sl.classList.add("is-active");
      var v = loadSlide(sl);
      v.muted = true;
      play(v);
      // Relance si la lecture n'a pas pu démarrer tout de suite (vidéo pas encore prête)
      v.addEventListener("canplay", function () {
        if (sl.classList.contains("is-active") && v.paused && !(lb && lb.open)) play(v);
      }, { once: true });
      hearIn(v);
      // Le suivant et le précédent se préparent, pour qu'aucun écran n'arrive vide
      var i = slides.indexOf(sl);
      unloadFar(i);
      loadSlide(slides[(i + 1) % slides.length]);
      loadSlide(slides[(i - 1 + slides.length) % slides.length], "metadata");
    };
    // Liste de tous les écrans : un clic y mène directement
    var listEl = slider.querySelector(".home-list");
    var listBtns = slides.map(function (sl, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      b.textContent = sl.getAttribute("aria-label");
      b.addEventListener("click", function () { goTo(i); });
      li.appendChild(b);
      if (listEl) listEl.appendChild(li);
      return b;
    });
    var markCurrent = function () {
      listBtns.forEach(function (b, i) { b.setAttribute("aria-current", i === curSlide ? "true" : "false"); });
    };
    // axis « x » : glissement latéral (balayage gauche / droite) ; sinon rideau vertical
    var go = function (dir, target, axis) {
      var T = axis === "x" ? "translateX" : "translateY";
      if (busy || (lb && lb.open)) return;
      busy = true;
      elapsed = 0; // la barre de progression repart de zéro
      var from = slides[curSlide];
      curSlide = target !== undefined ? target : (curSlide + dir + slides.length) % slides.length;
      var to = slides[curSlide];
      nowEl.textContent = pad2(curSlide + 1);
      markCurrent();
      activate(to);
      var vFrom = vidOf(from);
      if (!vFrom.muted) fadeTo(vFrom, 0, 700);
      var mFrom = from.querySelector(".slide-media"), mTo = to.querySelector(".slide-media"), lead;
      // fill « forwards » : chaque élément reste à sa position finale jusqu'au nettoyage,
      // sinon l'écran sortant réapparaît une image avant d'être masqué (petit saut visible)
      var anims = [];
      var anim = function (el, frames, opts) {
        opts.fill = "forwards";
        var a = el.animate(frames, opts);
        anims.push(a);
        return a;
      };
      if (dir > 0) {
        // L'écran actuel monte et découvre le suivant, qui se pose en douceur
        from.classList.add("is-moving");
        lead = anim(from, [{ transform: T + "(0)" }, { transform: T + "(-100%)" }], { duration: DUR, easing: EASE });
        anim(mFrom, [{ transform: T + "(0)" }, { transform: T + "(45%)" }], { duration: DUR, easing: EASE });
        anim(mTo, [{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: DUR + 300, easing: OUT });
      } else {
        // En remontant, l'écran précédent redescend par-dessus
        to.classList.add("is-moving");
        lead = anim(to, [{ transform: T + "(-100%)" }, { transform: T + "(0)" }], { duration: DUR, easing: EASE });
        anim(mTo, [{ transform: T + "(45%)" }, { transform: T + "(0)" }], { duration: DUR, easing: EASE });
        anim(mFrom, [{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { duration: DUR, easing: EASE });
      }
      from.querySelectorAll(".slide-title span").forEach(function (sp) {
        anim(sp, [{ transform: "translateY(0)" }, { transform: "translateY(-110%)" }],
          { duration: 450, easing: "cubic-bezier(0.55, 0, 1, 0.45)" });
      });
      titleIn(to, 420);
      lead.finished.then(function () {
        // Le rideau est passé : l'écran sortant est masqué (il reste figé hors champ)
        from.classList.remove("is-active", "is-moving");
        to.classList.remove("is-moving");
        vFrom.pause();
        vFrom.muted = true;
      });
      Promise.all(anims.map(function (a) { return a.finished; })).then(function () {
        // Tout est fini : les positions finales sont les positions normales, on libère
        anims.forEach(function (a) { a.cancel(); });
        busy = false;
      });
    };

    var goTo = function (i) { if (i !== curSlide) go(i > curSlide ? 1 : -1, i); };

    // Barre de progression : 9 s par projet, puis le suivant ; en pause si un film est ouvert,
    // si l'onglet est caché, pendant une transition ou pendant l'intro
    var SLIDE_MS = 9000, elapsed = 0, lastT = performance.now(), introUntil = 0;
    // Pas d'avance automatique quand on est en train de lire ou de viser : souris sur la liste,
    // le titre ou les flèches, souris qui vient de bouger, ou navigation au clavier.
    // Avec « Réduire les animations », pas d'avance automatique du tout.
    var noAuto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hovering = false, focusIn = false, lastMove = -1e9;
    slider.querySelectorAll(".home-nav, .slide-title, .slider-arrow").forEach(function (el) {
      el.addEventListener("pointerenter", function () { hovering = true; });
      el.addEventListener("pointerleave", function () { hovering = false; });
    });
    slider.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") lastMove = performance.now(); });
    slider.addEventListener("focusin", function (e) {
      try { focusIn = e.target.matches(":focus-visible"); } catch (err) { focusIn = false; }
    });
    slider.addEventListener("focusout", function () { focusIn = false; });
    if (noAuto) { var pb = slider.querySelector(".slider-progress"); if (pb) pb.hidden = true; }
    var bar = slider.querySelector(".slider-progress i");
    var tick = function (t) {
      var dt = Math.min(100, t - lastT);
      lastT = t;
      var paused = (lb && lb.open) || document.hidden || busy || t < introUntil ||
        noAuto || hovering || focusIn || t - lastMove < 2500;
      if (!paused) elapsed += dt;
      if (bar) bar.style.transform = "scaleX(" + Math.min(1, elapsed / SLIDE_MS) + ")";
      if (elapsed >= SLIDE_MS && !paused) go(1);
      requestAnimationFrame(tick);
    };
    if (!noAuto) requestAnimationFrame(tick);

    // Molette ou pavé tactile : un projet par geste (l'inertie ne fait pas sauter d'écrans)
    var lastWheel = 0;
    window.addEventListener("wheel", function (e) {
      if (lb && lb.open) return;
      var now = performance.now(), fresh = now - lastWheel > 260;
      lastWheel = now;
      if (Math.abs(e.deltaY) < 4 || !fresh) return;
      go(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (lb && lb.open) return;
      // Espace et Entrée gardent leur rôle sur un bouton ou un lien (son, liste, « watch »…)
      if (e.key === " " && e.target.closest && e.target.closest("button, a, input, [role=slider]")) return;
      if (["ArrowDown", "PageDown", " "].indexOf(e.key) > -1) { e.preventDefault(); go(1); }
      if (["ArrowUp", "PageUp"].indexOf(e.key) > -1) { e.preventDefault(); go(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(1, undefined, "x"); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1, undefined, "x"); }
    });
    // Au doigt : glisser vers le haut / la gauche = projet suivant, vers le bas / la droite = précédent
    var x0 = null, y0 = null;
    slider.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (y0 === null) return;
      var dx = x0 - e.changedTouches[0].clientX, dy = y0 - e.changedTouches[0].clientY;
      x0 = y0 = null;
      if (Math.abs(dx) > Math.abs(dy)) { if (Math.abs(dx) > 40) go(dx > 0 ? 1 : -1, undefined, "x"); }
      else if (Math.abs(dy) > 40) go(dy > 0 ? 1 : -1);
    }, { passive: true });
    slider.querySelector(".slider-prev").addEventListener("click", function () { go(-1); });
    slider.querySelector(".slider-next").addEventListener("click", function () { go(1); });

    // Garde-fou : si la vidéo du projet affiché s'est arrêtée (réseau, onglet repassé au
    // premier plan…), on la relance
    setInterval(function () {
      var v = vidOf(slides[curSlide]);
      if (v.paused && !busy && !document.hidden && !(lb && lb.open)) play(v);
    }, 1500);

    document.addEventListener("visibilitychange", function () {
      var v = vidOf(slides[curSlide]);
      if (!document.hidden && v.paused && !(lb && lb.open)) play(v);
    });

    sliderApi = {
      sound: function (on) { var v = vidOf(slides[curSlide]); if (on) hearIn(v); else hearOut(v); },
      resume: function () { var v = vidOf(slides[curSlide]); v.muted = true; play(v); hearIn(v); }
    };
    // Intro (première visite de la session) : le nom, puis le rideau monte sur le premier projet
    var intro = document.querySelector(".intro");
    var introDelay = 0;
    if (intro && !root.classList.contains("intro-seen")) {
      introDelay = 1500;
      introUntil = performance.now() + introDelay + 1000;
      try { sessionStorage.setItem("db-intro", "1"); } catch (e) {}
      setTimeout(function () {
        intro.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
          { duration: 1000, easing: EASE, fill: "forwards" }).finished.then(function () { intro.remove(); });
      }, introDelay);
    } else if (intro) {
      intro.remove();
    }
    // Retour depuis une page projet : on reprend sur l'écran qu'on avait quitté
    if (restoreHere && restoreHere.slide > 0 && restoreHere.slide < slides.length) {
      curSlide = restoreHere.slide;
      nowEl.textContent = pad2(curSlide + 1);
    }
    titleIn(slides[curSlide], introDelay + 450);
    activate(slides[curSlide]);
    markCurrent();
  }

  /* ---------- Vue « index » : la liste des projets, le film flotte près du curseur ---------- */

  var indexList = document.querySelector(".work-index");
  var floatBox = null, floatVideo = null;
  if (indexList && openFilm) {
    var main = indexList.closest("main");
    var projects = tiles.filter(function (t) { return !t.classList.contains("tile-reel"); });
    var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    projects.forEach(function (tile, i) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = '<span class="ix-num"></span><span class="ix-title"></span><span class="ix-role"></span>';
      b.querySelector(".ix-num").textContent = String(i + 1).padStart(2, "0");
      b.querySelector(".ix-title").textContent = tile.getAttribute("aria-label");
      b.querySelector(".ix-role").textContent = tile.dataset.role || "";
      b.addEventListener("click", function () {
        if (tile.dataset.page) goToProject(new URL(tile.dataset.page, location.href).href, { y: window.scrollY });
        else openFilm(tile);
      });
      li.appendChild(b);
      indexList.appendChild(li);
      if (!finePointer) return;
      b.addEventListener("pointerenter", function (e) {
        var src = tile.querySelector("video[data-preview]");
        if (!floatBox.classList.contains("is-on")) placeFloat(e, true);
        if (floatVideo.getAttribute("src") !== src.getAttribute("src")) {
          floatVideo.src = src.getAttribute("src");
          floatVideo.poster = src.poster;
        }
        floatVideo.muted = true;
        play(floatVideo);
        hearIn(floatVideo);
        floatBox.classList.add("is-on");
      });
      b.addEventListener("pointerleave", function () {
        hearOut(floatVideo);
        floatBox.classList.remove("is-on");
      });
    });

    if (finePointer) {
      floatBox = document.createElement("div");
      floatBox.className = "index-float";
      floatBox.setAttribute("aria-hidden", "true");
      floatVideo = document.createElement("video");
      floatVideo.muted = true;
      floatVideo.loop = true;
      floatVideo.playsInline = true;
      floatBox.appendChild(floatVideo);
      // Le cadre flottant prend le format du film (vertical ou horizontal)
      floatVideo.addEventListener("loadedmetadata", function () {
        floatBox.classList.toggle("is-portrait", floatVideo.videoHeight > floatVideo.videoWidth);
      });
      document.body.appendChild(floatBox);
      var fx = 0, fy = 0, gx = 0, gy = 0, fraf = 0;
      var glide = function () {
        fx += (gx - fx) * 0.18;
        fy += (gy - fy) * 0.18;
        floatBox.style.transform = "translate3d(" + fx + "px," + fy + "px,0)";
        fraf = Math.abs(gx - fx) + Math.abs(gy - fy) > 0.5 ? requestAnimationFrame(glide) : 0;
      };
      var placeFloat = function (e, jump) {
        var w = floatBox.offsetWidth, h = floatBox.offsetHeight;
        gx = Math.min(e.clientX + 28, innerWidth - w - 12);
        gy = Math.max(12, Math.min(e.clientY - h / 2, innerHeight - h - 12));
        if (jump) { fx = gx; fy = gy; floatBox.style.transform = "translate3d(" + fx + "px," + fy + "px,0)"; }
        else if (!fraf) fraf = requestAnimationFrame(glide);
      };
      indexList.addEventListener("pointermove", function (e) { placeFloat(e, false); });
      indexList.addEventListener("pointerleave", function () {
        floatBox.classList.remove("is-on");
        floatVideo.pause();
      });
    }

    var setView = function (view) {
      var isIndex = view === "index";
      main.classList.toggle("is-index", isIndex);
      indexList.hidden = !isIndex;
      document.querySelectorAll(".view-switch button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.view === view ? "true" : "false");
      });
      store.set("db-view", view);
    };
    document.querySelectorAll(".view-switch button").forEach(function (b) {
      b.addEventListener("click", function () { setView(b.dataset.view); });
    });
    if (store.get("db-view") === "index") setView("index");
  }

  /* ---------- Page d'un projet : le film démarre si l'on vient de cliquer sur le projet
     (avec le son quand le navigateur l'autorise, sinon on attend le bouton lecture) ---------- */

  var projectVideo = document.querySelector(".project-player video");
  if (projectVideo && readSession("db-autoplay") === "1") play(projectVideo);
  writeSession("db-autoplay", null);

  var backLink = document.querySelector(".project-back a");
  if (backLink && returnState && returnState.path) {
    // le libellé dit où l'on revient : l'accueil, la page games ou la liste des projets
    if (returnState.path === "/" || /index\.html$/.test(returnState.path)) backLink.textContent = "← back";
    else if (/\/games\/$/.test(returnState.path)) backLink.textContent = "← games";
    backLink.href = returnState.path;
    backLink.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      writeSession("db-restore", "1");
      var from = "";
      try { from = new URL(document.referrer).pathname; } catch (err) {}
      // venu tout droit de cette page : le retour du navigateur la retrouve telle quelle
      if (from === returnState.path && history.length > 1) history.back();
      else location.href = returnState.path;
    });
  }

  /* ---------- Page d'un projet : le lecteur prend la forme exacte du film ---------- */

  document.querySelectorAll(".project-player:not(.is-portrait) video").forEach(function (v) {
    var fit = function () {
      if (v.videoWidth && v.videoHeight) {
        var box = v.parentNode, wide = v.videoWidth / v.videoHeight >= 1.3;
        box.style.height = "auto";
        box.style.aspectRatio = v.videoWidth + " / " + v.videoHeight;
        // Film large : toute la largeur, sans plafond de hauteur (sinon il rétrécit et laisse un vide à droite).
        // Film carré (Sandro lookbook) : 80 % de la hauteur d'écran, centré, sinon il déborde de l'écran.
        box.style.maxHeight = wide ? "none" : "80vh";
        box.style.margin = wide ? "" : "0 auto";
      }
    };
    if (v.readyState >= 1) fit(); else v.addEventListener("loadedmetadata", fit);
  });

  /* ---------- Curseur « play » sur les tuiles (souris uniquement) ---------- */

  if (tiles.length && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var cursor = document.createElement("div");
    cursor.className = "play-cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.textContent = "play";
    document.body.appendChild(cursor);
    root.classList.add("has-play-cursor");
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
    var follow = function () {
      cx += (tx - cx) * 0.25;
      cy += (ty - cy) * 0.25;
      cursor.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5 ? requestAnimationFrame(follow) : 0;
    };
    tiles.forEach(function (tile) {
      tile.addEventListener("pointerenter", function (e) {
        cx = tx = e.clientX; cy = ty = e.clientY;
        cursor.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
        cursor.classList.add("is-on");
      });
      tile.addEventListener("pointermove", function (e) {
        tx = e.clientX; ty = e.clientY;
        cursor.classList.toggle("is-on", !e.target.closest(".st-play"));
        if (!raf) raf = requestAnimationFrame(follow);
      });
      tile.addEventListener("pointerleave", function () { cursor.classList.remove("is-on"); });
      tile.addEventListener("click", function () { cursor.classList.remove("is-on"); });
    });
  }

  /* ---------- En-tête : s'efface en descendant, revient en remontant ---------- */

  var header = document.querySelector(".site-header");
  if (header) {
    var lastY = window.scrollY;
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      if (Math.abs(y - lastY) < 6) return;
      root.classList.toggle("header-hidden", y > lastY && y > 120);
      lastY = y;
    }, { passive: true });
  }

  /* ---------- Apparition douce des tuiles au défilement ---------- */

  var reveal = document.querySelectorAll(".tile, .game, .player");
  if (reveal.length && "IntersectionObserver" in window) {
    root.classList.add("js-reveal");
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    reveal.forEach(function (el) { ro.observe(el); });
  }

  /* ---------- Lecteur audio ---------- */

  var player = document.querySelector(".player");
  if (player) {
    var audio = player.querySelector("audio");
    var buttons = Array.prototype.slice.call(player.querySelectorAll(".tracks button"));
    var titleEl = player.querySelector(".now-title");
    var artistEl = player.querySelector(".now-artist");
    var timeEl = player.querySelector(".player-time");
    var fill = player.querySelector(".rail-fill");
    var rail = player.querySelector(".rail");
    var pp = player.querySelector(".pp");
    var current = 0;

    var fmt = function (s) {
      if (!isFinite(s)) return "0:00";
      s = Math.floor(s);
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    };
    var setPlaying = function (on) {
      pp.setAttribute("aria-label", on ? "Pause" : "Play");
      pp.querySelector(".i-play").style.display = on ? "none" : "";
      pp.querySelector(".i-pause").style.display = on ? "" : "none";
    };
    var load = function (i, autoplay) {
      current = (i + buttons.length) % buttons.length;
      var b = buttons[current];
      buttons.forEach(function (x) { x.setAttribute("aria-current", x === b ? "true" : "false"); });
      titleEl.textContent = b.querySelector(".t").textContent;
      artistEl.textContent = b.querySelector(".a").textContent;
      audio.src = b.dataset.src;
      fill.style.width = "0";
      timeEl.textContent = "0:00";
      if (autoplay) audio.play();
    };

    buttons.forEach(function (b, i) {
      b.addEventListener("click", function () {
        if (i === current && audio.src) { audio.paused ? audio.play() : audio.pause(); }
        else load(i, true);
      });
    });
    pp.addEventListener("click", function () {
      if (!audio.src) load(current, true);
      else if (audio.paused) audio.play();
      else audio.pause();
    });
    player.querySelector(".prev").addEventListener("click", function () { load(current - 1, true); });
    player.querySelector(".next").addEventListener("click", function () { load(current + 1, true); });

    audio.addEventListener("play", function () { setPlaying(true); });
    audio.addEventListener("pause", function () { setPlaying(false); });
    audio.addEventListener("ended", function () { load(current + 1, true); });
    audio.addEventListener("timeupdate", function () {
      var d = audio.duration;
      fill.style.width = d ? (audio.currentTime / d) * 100 + "%" : "0";
      timeEl.textContent = fmt(audio.currentTime) + " / " + fmt(d);
      rail.setAttribute("aria-valuenow", d ? Math.round((audio.currentTime / d) * 100) : 0);
      rail.setAttribute("aria-valuetext", fmt(audio.currentTime));
    });

    var seek = function (e) {
      if (!audio.duration) return;
      var r = rail.getBoundingClientRect();
      audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
    };
    rail.addEventListener("pointerdown", function (e) {
      seek(e);
      rail.setPointerCapture(e.pointerId);
      rail.addEventListener("pointermove", seek);
    });
    rail.addEventListener("pointerup", function () { rail.removeEventListener("pointermove", seek); });
    rail.addEventListener("keydown", function (e) {
      if (!audio.duration) return;
      if (e.key === "ArrowRight") audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
      if (e.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
    });

    /* Lien direct vers un morceau : #id du bouton (data-id), sinon le premier */
    var startAt = 0;
    buttons.forEach(function (b, i) { if (b.dataset.id && location.hash === "#" + b.dataset.id) startAt = i; });
    load(startAt, false);
  }

  /* ---------- Page projets : les vignettes suivent le défilement avec un léger retard ----------
     Chaque colonne a son propre retard (plus marqué à droite) : la grille s'étire un peu
     pendant le défilement, puis se resserre. */

  var driftTiles = Array.prototype.slice.call(document.querySelectorAll(".grid .tile, .strip .tile, .grid-wide .tile"));
  if (driftTiles.length && window.matchMedia("(min-width: 768px)").matches) {
    var factors = [];
    var measure = function () {
      factors = driftTiles.map(function (t) {
        var pr = t.parentElement.getBoundingClientRect(), tr = t.getBoundingClientRect();
        var x = (tr.left + tr.width / 2 - pr.left) / Math.max(1, pr.width);
        return 0.35 + x * 0.9;
      });
    };
    measure();
    window.addEventListener("resize", measure);
    // driftY, et non lastY : ce nom est déjà pris par l'en-tête dans la même fonction
    var driftY = window.scrollY, vel = 0, running = false;
    var drift = function () {
      var dy = window.scrollY - driftY;
      driftY = window.scrollY;
      vel += (dy - vel) * 0.12; // le retard : la vitesse est suivie avec inertie
      var off = Math.max(-26, Math.min(26, vel * 1.4));
      if (Math.abs(off) < 0.05 && dy === 0) {
        // la grille s'est resserrée : on arrête la boucle jusqu'au prochain défilement
        driftTiles.forEach(function (t) { t.style.translate = ""; });
        running = false;
        return;
      }
      driftTiles.forEach(function (t, i) { t.style.translate = "0 " + (off * factors[i]).toFixed(2) + "px"; });
      requestAnimationFrame(drift);
    };
    window.addEventListener("scroll", function () {
      if (!running) { running = true; requestAnimationFrame(drift); }
    }, { passive: true });
  }
})();
