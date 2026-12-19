/* Worth the Drive — shared behaviour.
   Small and dependency-free. Nothing here is required to read the site:
   content is visible without JS (see .no-js rules in the stylesheet). */

(function () {
  'use strict';

  /* --- Mobile menu ------------------------------------------------------ */

  var menu = document.getElementById('mobileMenu');
  var openBtn = document.getElementById('menuBtn');
  var closeBtn = document.getElementById('menuClose');

  function setMenu(open) {
    if (!menu || !openBtn) return;
    menu.setAttribute('data-open', open ? 'true' : 'false');
    openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    openBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.setAttribute('data-menu-open', open ? 'true' : 'false');
    if (open) {
      var first = menu.querySelector('a');
      if (first) first.focus();
    } else {
      openBtn.focus();
    }
  }

  if (openBtn) openBtn.addEventListener('click', function () {
    setMenu(menu.getAttribute('data-open') !== 'true');
  });
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); });
  if (menu) {
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu && menu.getAttribute('data-open') === 'true') setMenu(false);
  });
  // Close the panel if the viewport grows past the nav breakpoint.
  var wide = window.matchMedia('(min-width: 1024px)');
  var onWide = function (m) { if (m.matches) setMenu(false); };
  if (wide.addEventListener) wide.addEventListener('change', onWide);

  /* --- Scroll reveal ----------------------------------------------------
     One entrance pattern only: fade + 12px rise, once. Reduced motion and
     missing IntersectionObserver both fall back to "everything visible". */

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var targets = document.querySelectorAll('.reveal');

  if (reduce || !('IntersectionObserver' in window)) {
    for (var i = 0; i < targets.length; i++) targets[i].classList.add('is-visible');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* --- Scrollspy sub-nav (long Studio page) ----------------------------- */

  var subnav = document.querySelector('[data-scrollspy]');
  if (subnav && 'IntersectionObserver' in window) {
    var links = [].slice.call(subnav.querySelectorAll('a[href^="#"]'));
    var sections = links
      .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
      .filter(Boolean);

    var mark = function (id) {
      links.forEach(function (a) {
        a.classList.toggle('is-current', a.getAttribute('href') === '#' + id);
      });
    };

    var spy = new IntersectionObserver(function (entries) {
      // Pick the entry nearest the top of the reading area.
      var visible = entries.filter(function (e) { return e.isIntersecting; });
      if (!visible.length) return;
      visible.sort(function (x, y) { return x.boundingClientRect.top - y.boundingClientRect.top; });
      mark(visible[0].target.id);
    }, { rootMargin: '-30% 0px -60%', threshold: 0 });

    sections.forEach(function (s) { spy.observe(s); });
  }

  /* --- Contact form -----------------------------------------------------
     Submits over fetch and inspects the response. Success is only ever shown
     when the service confirms it; every failure path surfaces a real error
     plus a fallback that always works (phone + a pre-filled mail draft).
     A message must never be silently dropped. */

  /* --- Contact form -------------------------------------------------------
     Posts normally to FormSubmit rather than over fetch. The AJAX endpoint
     cannot present a captcha, which is why the captcha had been turned off —
     and with it off, bots were POSTing straight to the endpoint scraped from
     this page's source, never touching the form at all. No client-side trick
     helps against that; only the service can reject it.

     The cost is a round trip instead of an inline reply, so FormSubmit sends
     the visitor back here with ?sent=1 and the confirmation is shown below. */
  var cForm = document.getElementById('contactForm');
  var cStatus = document.getElementById('contactStatus');

  if (cStatus && /[?&]sent=1/.test(window.location.search)) {
    cStatus.className = 'form-status is-ok';
    cStatus.textContent = 'Thanks — your message is on its way. We reply within 24 hours.';
    // Drop the flag so a refresh does not re-congratulate them.
    if (window.history.replaceState) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    cStatus.scrollIntoView({ block: 'center' });
  }

  if (cForm) {
    var cBtn = document.getElementById('contactSubmit');
    cForm.addEventListener('submit', function () {
      // Kept as a second filter. It only catches bots that render the form;
      // the captcha is what stops the ones that do not.
      var honey = cForm.querySelector('[name="_honey"]');
      if (honey && honey.value) return;
      if (cBtn) { cBtn.disabled = true; cBtn.textContent = 'Sending…'; }
    });
  }

  /* --- Founders spots remaining -----------------------------------------
     Driven by /founders.json so the number can be updated by editing one file
     on github.com — no rebuild. The counter stays hidden unless that file
     holds a real whole number within range, so a missing, malformed or stale
     file shows nothing rather than something wrong. */

  var counters = document.querySelectorAll('[data-founders-count]');
  if (counters.length) {
    fetch('founders.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        var left = data.remaining;
        // Reject anything that is not a plain whole number.
        if (typeof left !== 'number' || !isFinite(left) || Math.floor(left) !== left) return;

        var total = 0;
        counters.forEach(function (el) {
          total = parseInt(el.getAttribute('data-founders-total'), 10);
          if (!total || left < 0 || left > total) return;   // out of range: stay hidden
          el.textContent = left === 0
            ? 'Founders Club sold out — all ' + total + ' founding memberships issued'
            : left + ' of ' + total + ' founding memberships remaining';
          el.hidden = false;
        });
        // Sold out: every Founders call to action becomes the waitlist (Josh's brief
        // 2026-11-28 §12A). The labels come from site.json via data attributes.
        if (left === 0 && total) {
          document.querySelectorAll('[data-founders-cta]').forEach(function (a) {
            var label = a.getAttribute('data-soldout-label');
            var href = a.getAttribute('data-soldout-href');
            if (label) a.textContent = label;
            if (href) a.setAttribute('href', href);
          });
        }
      })
      .catch(function () { /* offline or missing: the counter simply never appears */ });
  }

  /* --- WTD software plans (home page, AD-140) ------------------------------
     Every plan name, line and price comes from the members app's public
     pricing JSON (data-pricing-api), which allows this site's origin. Nothing
     is typed here. Text goes in with textContent only. A plan that is "coming
     later" or has no price is left to the pricing page. Any failure (offline,
     blocked, a changed shape) leaves the grid hidden: the section is then just
     its button to the pricing page, never a wrong or half-drawn price. */

  var swGrid = document.querySelector('[data-wtd-software]');
  if (swGrid && window.fetch) {
    var swApi = swGrid.getAttribute('data-pricing-api');
    var swPage = swGrid.getAttribute('data-pricing-page');
    var swStr = function (v) { return typeof v === 'string' && v.length > 0 && v.length < 200 ? v : null; };
    var swEl = function (tag, cls, text) {
      var el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    var swArrow = function () {
      var NS = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'icon icon-sm');
      svg.setAttribute('aria-hidden', 'true');
      var use = document.createElementNS(NS, 'use');
      use.setAttribute('href', '#i-arrow-right');
      svg.appendChild(use);
      return svg;
    };
    // The big number, its unit, and one line under it; null when the price is not one we can draw.
    var swPrice = function (price) {
      if (!price || typeof price !== 'object') return null;
      if (price.free) return swStr(price.text) ? { big: price.text, unit: '', sub: null } : null;
      var m = price.monthly;
      if (!m || typeof m !== 'object') return null;
      if (price.perBay) {
        var first = Array.isArray(m.tiers) && m.tiers[0];
        if (!first || !swStr(first.text) || !swStr(m.text)) return null;
        return { big: first.text, unit: '/bay/mo', sub: m.text };
      }
      if (!swStr(m.text)) return null;
      var y = price.yearly;
      return { big: m.text, unit: '/mo', sub: y && swStr(y.text) ? 'or ' + y.text + ' a year' : null };
    };

    if (swApi && swPage) {
      fetch(swApi, { mode: 'cors', credentials: 'omit' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !Array.isArray(data.plans)) return;
          // The waiting list goes away, and the note becomes the app's own, only on an explicit installerReady: true.
          if (data.installerReady === true) {
            document.querySelectorAll('[data-sw-dev]').forEach(function (el) { el.hidden = true; });
            var note = data.notice || {};
            var noteTitle = document.querySelector('[data-sw-note-title]');
            var noteText = document.querySelector('[data-sw-note-text]');
            if (noteTitle) noteTitle.textContent = (swStr(note.title) || 'Free beta') + '.';
            if (noteText && swStr(note.text)) noteText.textContent = note.text;
          }
          var groups = {};
          (Array.isArray(data.groups) ? data.groups : []).forEach(function (g) {
            if (g && swStr(g.id) && swStr(g.name)) groups[g.id] = g.name;
          });
          var cards = [];
          data.plans.forEach(function (plan) {
            if (!plan || plan.comingLater) return;
            var name = swStr(plan.name);
            var id = swStr(plan.id);
            var price = swPrice(plan.price);
            if (!name || !id || !/^[a-z0-9_-]+$/.test(id) || !price) return;

            var li = swEl('li', 'sw-card');
            if (groups[plan.group]) li.appendChild(swEl('span', 'sw-group', groups[plan.group]));
            li.appendChild(swEl('h3', 'sw-name', name));
            if (swStr(plan.pitch)) li.appendChild(swEl('p', 'sw-pitch', plan.pitch));
            var p = swEl('p', 'sw-price', price.big);
            if (price.unit) p.appendChild(swEl('span', null, price.unit));
            li.appendChild(p);
            if (price.sub) li.appendChild(swEl('p', 'sw-sub', price.sub));
            var a = swEl('a', 'link-arrow', 'Plan details ');
            a.href = swPage + '#plan-' + id;
            a.setAttribute('aria-label', name + ' plan details');
            a.appendChild(swArrow());
            li.appendChild(a);
            cards.push(li);
          });
          if (!cards.length) return;
          cards.forEach(function (li) { swGrid.appendChild(li); });
          swGrid.hidden = false;
        })
        .catch(function () { /* blocked or offline: the button to the pricing page stays */ });
    }
  }

  /* --- Pay-option switch on the Membership plan cards ---------------------
     Month to month / 12-month commitment / 12 months prepaid. Every amount is
     already in the page (generated); this only chooses which one shows. Without
     JS the switch is hidden and all three show (CSS .no-js). */
  document.querySelectorAll('[data-plans]').forEach(function (box) {
    var buttons = [].slice.call(box.querySelectorAll('[data-mode-btn]'));
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-mode-btn');
        box.setAttribute('data-mode', mode);
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      });
    });
  });

  /* --- Swipe dots for the mobile tier row ------------------------------- */

  document.querySelectorAll('[data-swipe]').forEach(function (row) {
    var dots = document.querySelector('[data-swipe-dots="' + row.getAttribute('data-swipe') + '"]');
    if (!dots) return;
    var cards = row.children;
    var marks = dots.children;

    function sync() {
      var mid = row.scrollLeft + row.clientWidth / 2;
      var best = 0, bestDist = Infinity;
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var center = c.offsetLeft + c.offsetWidth / 2;
        var d = Math.abs(center - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      }
      for (var j = 0; j < marks.length; j++) {
        marks[j].classList.toggle('is-active', j === best);
      }
    }

    var ticking = false;
    row.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { sync(); ticking = false; });
    }, { passive: true });
    sync();
  });

  /* ── ProTee VX rotator ──────────────────────────────────────────────────
     Coverflow rotation of the data-point cards. Auto-advances, pauses on
     hover, focus and when scrolled out of view, and stops entirely if the
     visitor has asked for reduced motion. Arrow keys work when focused. */
  document.querySelectorAll('[data-rotator]').forEach(function (root) {
    var stage  = root.querySelector('[data-rotator-stage]');
    var dotBox = root.querySelector('[data-rotator-dots]');
    if (!stage) return;

    var slides = Array.prototype.slice.call(stage.children);
    var count  = slides.length;
    if (count < 2) return;

    var index  = 0;
    var timer  = null;
    var paused = false;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DELAY  = 4200;

    // Dots are built here rather than in the template: their number always
    // matches the slides, so the two cannot fall out of step.
    var dots = [];
    if (dotBox) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Show data point ' + (i + 1));
        b.addEventListener('click', function () { go(i); restart(); });
        dotBox.appendChild(b);
        dots.push(b);
      });
      dotBox.removeAttribute('aria-hidden');
    }

    function go(next) {
      index = (next + count) % count;
      slides.forEach(function (slide, i) {
        // Shortest signed distance around the ring, so wrapping does not
        // send a card sliding the long way across the stage.
        var d = i - index;
        if (d >  count / 2) d -= count;
        if (d < -count / 2) d += count;
        if (d >= -2 && d <= 2) slide.setAttribute('data-pos', String(d));
        else slide.removeAttribute('data-pos');
        slide.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      });
      dots.forEach(function (dot, i) { dot.classList.toggle('is-active', i === index); });
    }

    function tick()    { if (!paused) go(index + 1); }
    function start()   { if (!reduce && !timer) timer = setInterval(tick, DELAY); }
    function stop()    { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    root.addEventListener('mouseenter', function () { paused = true; });
    root.addEventListener('mouseleave', function () { paused = false; });
    root.addEventListener('focusin',    function () { paused = true; });
    root.addEventListener('focusout',   function () { paused = false; });

    var prev = root.querySelector('[data-rotator-prev]');
    var next = root.querySelector('[data-rotator-next]');
    if (prev) prev.addEventListener('click', function () { go(index - 1); restart(); });
    if (next) next.addEventListener('click', function () { go(index + 1); restart(); });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft')  { go(index - 1); restart(); }
      if (e.key === 'ArrowRight') { go(index + 1); restart(); }
    });

    // Don't burn cycles rotating a carousel nobody is looking at.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { entry.isIntersecting ? start() : stop(); });
      }, { threshold: 0.25 }).observe(root);
    } else {
      start();
    }

    go(0);
  });

  /* --- Photo rail --------------------------------------------------------
     Arrows page the On Tour gallery one viewport at a time and hide when
     there is nothing further that way, so they never sit there doing
     nothing. Touch swipe and keyboard scrolling are native. */
  document.querySelectorAll('[data-rail]').forEach(function (rail) {
    var wrap = rail.parentElement;
    var prev = wrap.querySelector('[data-rail-prev]');
    var next = wrap.querySelector('[data-rail-next]');
    if (!prev || !next) return;

    function sync() {
      var max = rail.scrollWidth - rail.clientWidth;
      // 2px of slack: sub-pixel layout leaves scrollLeft a hair short of max.
      prev.hidden = rail.scrollLeft <= 2;
      next.hidden = rail.scrollLeft >= max - 2;
    }

    function page(dir) {
      rail.scrollBy({ left: dir * rail.clientWidth * 0.9, behavior: 'smooth' });
    }

    prev.addEventListener('click', function () { page(-1); });
    next.addEventListener('click', function () { page(1); });

    var ticking = false;
    rail.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { sync(); ticking = false; });
    });

    if ('ResizeObserver' in window) new ResizeObserver(sync).observe(rail);
    window.addEventListener('load', sync);
    sync();
  });

  /* --- Campaign measurement ---------------------------------------------
     A list sign-up leaves the site (the form posts to Mailchimp in a new tab),
     so GA4 never sees it. Record one generate_lead event per submit with the
     list chosen, so a Facebook post's UTM link can be credited with sign-ups.
     No name or email is sent to Google. */
  document.querySelectorAll('form[action*="list-manage.com"]').forEach(function (form) {
    form.addEventListener('submit', function () {
      if (typeof window.gtag !== 'function') return;
      var interest = form.querySelector('[name="INTEREST"]');
      window.gtag('event', 'generate_lead', {
        lead_list: interest && interest.value === 'Founders Club' ? 'founders_priority_list' : 'membership_waitlist',
        page: window.location.pathname
      });
    });
  });

  /* --- Waitlist form intent ----------------------------------------------
     One form, one Mailchimp audience. "Reserve a Founders Spot" and "Reserve
     this tier" both land here, so they say which one they meant rather than
     dropping the visitor into a generic signup with the context lost.

     The fields are visible and the visitor can change them — this only sets a
     starting value. Without JS the form still works; they pick it themselves. */
  var interestField = document.querySelector('[data-interest]');
  var tierField     = document.querySelector('select[name="TIER"]');

  function preselect(link) {
    var interest = link.getAttribute('data-preselect-interest');
    var tier     = link.getAttribute('data-preselect-tier');
    if (interest && interestField) interestField.value = interest;
    if (tier && tierField) {
      // Only if the tier is actually an option — names could drift.
      for (var i = 0; i < tierField.options.length; i++) {
        if (tierField.options[i].value === tier) { tierField.value = tier; break; }
      }
    }
  }

  document.querySelectorAll('[data-preselect-interest], [data-preselect-tier]')
    .forEach(function (link) {
      link.addEventListener('click', function () { preselect(link); syncSubmitLabel(); });
    });

  /* The button said "Join the Waitlist" even with Founders Club chosen directly
     above it, which read as though the choice had been ignored. */
  var submitBtn = document.querySelector('[data-submit-label]');
  var defaultLabel = submitBtn ? submitBtn.textContent : '';

  function syncSubmitLabel() {
    if (!submitBtn || !interestField) return;
    submitBtn.textContent = interestField.value === 'Founders Club'
      ? 'Join the Founders Priority List'
      : (submitBtn.getAttribute('data-waitlist-label') || defaultLabel);
  }

  if (interestField) interestField.addEventListener('change', syncSubmitLabel);

  /* Arriving from another page. A founders CTA on the homepage links to
     membership.html#founders, and without this the visitor would land on the
     right section with the wrong option selected and have to set it by hand —
     which is the second click this whole change exists to remove. */
  if (interestField && (window.location.hash === '#founders' || window.location.hash === '#priority-list')) {
    interestField.value = 'Founders Club';
  }

  syncSubmitLabel();

})();
