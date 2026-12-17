/* =========================================================
   Mr BENZ — Application logic
   Bilingual FR/EN, fleet filtering, live rental pricing,
   WhatsApp booking dispatch, Emil-style UI choreography.
   ========================================================= */
(function () {
  'use strict';

  const CFG = window.MRB_CONFIG;
  const CARS = window.MRB_CARS;
  const I18N = window.MRB_I18N;

  const state = {
    lang: localStorage.getItem('mrb_lang') || (navigator.language?.startsWith('en') ? 'en' : 'fr'),
    filterMode: 'all',
    filterCat: 'all',
    bookMode: 'rent'
  };
  if (!I18N[state.lang]) state.lang = 'fr';

  const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.01c-.25.7-1.43 1.34-1.98 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07s.77-2.18 1.04-2.48c.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.96.3.15.49.22.57.35.07.12.07.72-.18 1.42z"/></svg>';
  const ARROW_ICON = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

  /* ---------- Helpers ---------- */
  function t(key, vars) {
    let str = (I18N[state.lang] && I18N[state.lang][key]) || I18N.fr[key] || key;
    if (vars) {
      Object.keys(vars).forEach(k => { str = str.replaceAll(`{${k}}`, vars[k]); });
    }
    return str;
  }

  function formatMoney(n) {
    if (n == null) return '';
    const locale = state.lang === 'en' ? 'en-US' : 'fr-FR';
    const num = Math.round(n).toLocaleString(locale);
    return CFG.currencyPosition === 'before' ? `${CFG.currency}${num}` : `${num} ${CFG.currency}`;
  }

  function formatKm(n) {
    const locale = state.lang === 'en' ? 'en-US' : 'fr-FR';
    return `${n.toLocaleString(locale)} km`;
  }

  function waUrl(message) {
    return `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(message)}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    const txt = document.getElementById('toastText');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  function openWhatsApp(message) {
    showToast(t('book.opening'));
    window.open(waUrl(message), '_blank', 'noopener');
  }

  function toISODate(d) {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function calcRental(car, startStr, startTime, endStr, endTime) {
    if (!startStr || !endStr) return null;
    const s = new Date(`${startStr}T${startTime || '10:00'}:00`);
    const e = new Date(`${endStr}T${endTime || '10:00'}:00`);
    const diffMs = e - s;
    if (isNaN(diffMs) || diffMs <= 0) return { invalid: true };
    const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    let total = null;
    if (car && car.priceDay) {
      if (days >= 30 && car.priceMonth) {
        total = Math.round((car.priceMonth / 30) * days);
      } else if (days >= 7 && car.priceWeek) {
        total = Math.round((car.priceWeek / 7) * days);
      } else {
        total = car.priceDay * days;
      }
    }
    return { days, total };
  }

  function locLabel(id) {
    const found = CFG.locations.find(l => l.id === id);
    return found ? found[state.lang] : id;
  }

  function populateTimeSelect(sel, defaultVal) {
    if (!sel) return;
    const prev = sel.value || defaultVal || '10:00';
    sel.innerHTML = '';
    for (let h = 8; h <= 21; h++) {
      for (let m = 0; m < 60; m += 30) {
        const val = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        if (val === prev) opt.selected = true;
        sel.appendChild(opt);
      }
    }
  }

  function populateLocationSelect(sel) {
    if (!sel) return;
    const prev = sel.value || CFG.locations[0].id;
    sel.innerHTML = CFG.locations.map(l => `<option value="${l.id}">${l[state.lang]}</option>`).join('');
    sel.value = prev;
  }

  /* ---------- Segmented control pill ---------- */
  function positionSegPill(seg) {
    if (!seg) return;
    const pill = seg.querySelector('.seg-pill, .hero-switcher-pill');
    const active = seg.querySelector('button[aria-selected="true"]');
    if (!pill || !active) return;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.transform = `translateX(${active.offsetLeft - 3}px)`;
  }

  /* ---------- Translation ---------- */
  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      el.placeholder = t(el.dataset.i18nPh);
    });
    document.querySelectorAll('[data-i18n-content]').forEach(el => {
      el.setAttribute('content', t(el.dataset.i18nContent));
    });

    // Lang switch state
    document.querySelectorAll('.lang').forEach(wrap => {
      wrap.dataset.lang = state.lang;
      wrap.querySelectorAll('button').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.setLang === state.lang));
      });
    });

    // Footer & direct WhatsApp
    const fp = document.getElementById('footerPhone');
    if (fp) { fp.textContent = CFG.phoneDisplay; fp.href = `tel:${CFG.phoneDisplay.replace(/\s+/g, '')}`; }
    const fe = document.getElementById('footerEmail');
    if (fe) { fe.textContent = CFG.email; fe.href = `mailto:${CFG.email}`; }
    const fa = document.getElementById('footerAddress');
    if (fa) fa.textContent = CFG.address;
    const fh = document.getElementById('footerHours');
    if (fh) fh.textContent = CFG.hours[state.lang];
    const yr = document.getElementById('yearNow');
    if (yr) yr.textContent = new Date().getFullYear();

    const generalWa = waUrl(t('wa.general'));
    const dBtn = document.getElementById('directWaBtn');
    if (dBtn) dBtn.href = generalWa;
    const mBtn = document.getElementById('mobileWaBtn');
    if (mBtn) mBtn.href = generalWa;

    // Re-render dynamic parts
    if (document.body.dataset.page === 'detail') {
      renderDetailPage();
    } else {
      populateHomeBooking();
      renderFleet();
      updateHeroPrice();
      requestAnimationFrame(() => {
        positionSegPill(document.getElementById('bookTabs'));
        positionSegPill(document.getElementById('modeFilter'));
        positionSegPill(document.getElementById('heroSwitcher'));
      });
    }
  }

  /* ---------- Header & Mobile menu ---------- */
  function initChrome() {
    const mobileBar = document.getElementById('mobileBar');
    if (mobileBar) {
      const onScroll = () => {
        mobileBar.classList.toggle('is-visible', window.scrollY > 420);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    const menu = document.getElementById('mobileMenu');
    const openBtn = document.getElementById('menuOpen');
    const closeBtn = document.getElementById('menuClose');
    if (menu && openBtn && closeBtn) {
      const toggle = open => {
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        openBtn.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
      };
      openBtn.addEventListener('click', () => toggle(true));
      closeBtn.addEventListener('click', () => toggle(false));
      menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggle(false)));
      window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) toggle(false);
      });
    }

    document.querySelectorAll('[data-set-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.setLang;
        localStorage.setItem('mrb_lang', state.lang);
        applyI18n();
      });
    });

    window.addEventListener('resize', () => {
      positionSegPill(document.getElementById('bookTabs'));
      positionSegPill(document.getElementById('modeFilter'));
      positionSegPill(document.getElementById('heroSwitcher'));
    });
  }

  /* ---------- Interactive Hero switcher (interruptible blur-crossfade) ---------- */
  let heroCarId = 'mercedes-g63';
  let heroSwapTimer = null;

  function updateHeroPrice() {
    const priceEl = document.getElementById('heroCarPrice');
    if (!priceEl) return;
    const car = CARS.find(c => c.id === heroCarId);
    if (!car) return;
    priceEl.textContent = `${t('card.from')} ${formatMoney(car.priceDay)}${t('card.perDay')}`;
  }

  function initHeroSwitcher() {
    const switcher = document.getElementById('heroSwitcher');
    const imgEl = document.getElementById('heroCarImg');
    const priceEl = document.getElementById('heroCarPrice');
    const quickBtn = document.getElementById('heroQuickBook');
    if (!switcher || !imgEl) return;

    // Preload the 3 hero preview images for instant swaps
    switcher.querySelectorAll('button[data-hero-car]').forEach(btn => {
      const c = CARS.find(x => x.id === btn.dataset.heroCar);
      if (c) { const im = new Image(); im.src = c.img; }
    });

    switcher.querySelectorAll('button[data-hero-car]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextId = btn.dataset.heroCar;
        if (nextId === heroCarId) return;
        const car = CARS.find(c => c.id === nextId);
        if (!car) return;

        heroCarId = nextId;
        switcher.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
        positionSegPill(switcher);

        // Interruptible blur-crossfade: clear any in-flight swap immediately
        clearTimeout(heroSwapTimer);
        imgEl.classList.add('is-swapping');
        if (priceEl) priceEl.classList.add('is-swapping');

        heroSwapTimer = setTimeout(() => {
          imgEl.src = car.img;
          imgEl.alt = `${car.brand} ${car.model}`;
          updateHeroPrice();
          requestAnimationFrame(() => {
            imgEl.classList.remove('is-swapping');
            if (priceEl) priceEl.classList.remove('is-swapping');
          });
        }, 120);
      });
    });

    if (quickBtn) {
      quickBtn.addEventListener('click', () => prefillBooking(heroCarId, 'rent'));
    }
  }

  /* ---------- Scroll reveals ---------- */
  let observer;
  function observeReveals(root) {
    const els = (root || document).querySelectorAll('.reveal, .clip-reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('is-in'));
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -60px 0px', threshold: 0.05 });
    }
    els.forEach(el => {
      if (!el.classList.contains('is-in')) observer.observe(el);
    });
  }

  /* ---------- Car card template ---------- */
  function carCardHTML(car, idx) {
    const isRent = car.modes.includes('rent');
    const isSale = car.modes.includes('sale');
    const badges = [];
    if (isRent) badges.push(`<span class="badge">${t('card.rent')}</span>`);
    if (isSale) badges.push(`<span class="badge badge-sale">${t('card.sale')}</span>`);

    const showSale = (!isRent) || (state.filterMode === 'sale' && isSale);
    const priceHTML = showSale
      ? `<small>${t('card.sale')}</small><strong>${formatMoney(car.salePrice)}</strong>`
      : `<small>${t('card.from')}</small><strong>${formatMoney(car.priceDay)}<span>${t('card.perDay')}</span></strong>`;

    const delay = Math.min(idx * 45, 220);

    return `
      <article class="car-card enter" style="--d:${delay}ms">
        <div class="car-media">
          <img src="${car.img}" alt="${car.brand} ${car.model}" loading="lazy" width="800" height="500">
          <div class="car-badges">
            <div class="badge-group">${badges.join('')}</div>
            <span class="avail">${t('card.available')}</span>
          </div>
        </div>
        <div class="car-body">
          <div class="car-title">
            <span class="car-brand">${car.brand}</span>
            <h3 class="car-model"><a href="vehicule.html?id=${car.id}">${car.model}</a></h3>
          </div>
          <div class="specs">
            <span>${car.hp} ${t('spec.hp')}</span>
            <span>${car.accel}s</span>
            <span>${t('spec.auto')}</span>
            <span>${car.seats} ${t('spec.seats')}</span>
          </div>
          <div class="car-foot">
            <div class="price">${priceHTML}</div>
            <div class="car-actions">
              <button type="button" class="btn btn-ghost btn-sm btn-book" data-quick-book="${car.id}" data-quick-mode="${showSale ? 'buy' : 'rent'}">${t('card.book')}</button>
              <a href="vehicule.html?id=${car.id}" class="icon-btn" aria-label="${t('card.details')} — ${car.brand} ${car.model}">${ARROW_ICON}</a>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /* ---------- Home: Fleet & Showroom ---------- */
  function renderFleet() {
    const grid = document.getElementById('carGrid');
    if (!grid) return;

    const list = CARS.filter(c => {
      if (state.filterMode !== 'all' && !c.modes.includes(state.filterMode)) return false;
      if (state.filterCat !== 'all' && c.category !== state.filterCat) return false;
      return true;
    });

    const countEl = document.getElementById('fleetCount');
    if (countEl) countEl.textContent = t('fleet.count', { n: list.length });

    if (!list.length) {
      grid.innerHTML = `<div class="empty">${t('fleet.empty')}</div>`;
      return;
    }
    grid.innerHTML = list.map((car, i) => carCardHTML(car, i)).join('');

    grid.querySelectorAll('[data-quick-book]').forEach(btn => {
      btn.addEventListener('click', () => {
        prefillBooking(btn.dataset.quickBook, btn.dataset.quickMode);
      });
    });
  }

  function renderShowroom() {
    const wrap = document.getElementById('showroomList');
    if (!wrap) return;
    const saleCars = CARS.filter(c => c.modes.includes('sale')).slice(0, 4);

    wrap.innerHTML = saleCars.map((car, i) => `
      <article class="show-row">
        <a href="vehicule.html?id=${car.id}" class="show-media clip-reveal">
          <img src="${car.img}" alt="${car.brand} ${car.model}" loading="lazy" width="960" height="600">
          <span class="index">0${i + 1} / 0${saleCars.length}</span>
        </a>
        <div class="show-info reveal">
          <div>
            <span class="car-brand">${car.brand}</span>
            <h3><a href="vehicule.html?id=${car.id}">${car.model}</a></h3>
          </div>
          <p>${car.desc[state.lang]}</p>
          <dl class="kv">
            <div><dt>${t('sale.year')}</dt><dd>${car.year}</dd></div>
            <div><dt>${t('sale.mileage')}</dt><dd>${formatKm(car.mileage)}</dd></div>
            <div><dt>${t('sale.power')}</dt><dd>${car.hp} ${t('spec.hp')}</dd></div>
            <div><dt>${t('sale.fuel')}</dt><dd>${t('fuel.' + car.fuel)}</dd></div>
          </dl>
          <div class="show-price">${formatMoney(car.salePrice)}</div>
          <div class="show-actions">
            <button type="button" class="btn btn-primary" data-sale-book="${car.id}" data-sale-req="test">${t('sale.cta')}</button>
            <button type="button" class="btn btn-ghost" data-sale-book="${car.id}" data-sale-req="offer">${t('sale.offer')}</button>
          </div>
        </div>
      </article>
    `).join('');

    wrap.querySelectorAll('[data-sale-book]').forEach(btn => {
      btn.addEventListener('click', () => {
        prefillBooking(btn.dataset.saleBook, 'buy', btn.dataset.saleReq);
      });
    });
    observeReveals(wrap);
  }

  /* ---------- Home: Booking widget ---------- */
  function populateHomeBooking() {
    const rentCar = document.getElementById('rentCar');
    const buyCar = document.getElementById('buyCar');
    if (!rentCar || !buyCar) return;

    const prevRent = rentCar.value;
    const prevBuy = buyCar.value;

    const rentCars = CARS.filter(c => c.modes.includes('rent'));
    const saleCars = CARS.filter(c => c.modes.includes('sale'));

    rentCar.innerHTML = `<option value="">${t('book.carAny')}</option>` +
      rentCars.map(c => `<option value="${c.id}">${c.brand} ${c.model} — ${formatMoney(c.priceDay)}${t('card.perDay')}</option>`).join('');
    buyCar.innerHTML = `<option value="">${t('book.carAny')}</option>` +
      saleCars.map(c => `<option value="${c.id}">${c.brand} ${c.model} — ${formatMoney(c.salePrice)}</option>`).join('');

    if (prevRent) rentCar.value = prevRent;
    if (prevBuy) buyCar.value = prevBuy;

    populateLocationSelect(document.getElementById('rentPickup'));
    populateLocationSelect(document.getElementById('rentReturn'));
    populateTimeSelect(document.getElementById('rentStartTime'), '10:00');
    populateTimeSelect(document.getElementById('rentEndTime'), '10:00');

    const startEl = document.getElementById('rentStart');
    const endEl = document.getElementById('rentEnd');
    const today = new Date();
    if (startEl && !startEl.value) {
      startEl.min = toISODate(today);
      startEl.value = toISODate(addDays(today, 1));
    }
    if (endEl && !endEl.value) {
      endEl.min = toISODate(addDays(today, 1));
      endEl.value = toISODate(addDays(today, 4));
    }

    updateRentSummary();
    updateBuySummary();
  }

  function updateRentSummary() {
    const summary = document.getElementById('rentSummary');
    if (!summary) return;
    const car = CARS.find(c => c.id === document.getElementById('rentCar').value);
    const res = calcRental(
      car,
      document.getElementById('rentStart').value,
      document.getElementById('rentStartTime').value,
      document.getElementById('rentEnd').value,
      document.getElementById('rentEndTime').value
    );
    if (!res || res.invalid) {
      summary.innerHTML = `<span>${t('book.pickDates')}</span>`;
      return;
    }
    const dLabel = t(res.days > 1 ? 'book.daysPl' : 'book.days', { n: res.days });
    summary.innerHTML = res.total
      ? `<span>${dLabel}</span><strong>≈ ${formatMoney(res.total)}</strong>`
      : `<span>${dLabel}</span>`;
  }

  function updateBuySummary() {
    const summary = document.getElementById('buySummary');
    if (!summary) return;
    const car = CARS.find(c => c.id === document.getElementById('buyCar').value);
    summary.innerHTML = car
      ? `<span>${t('detail.salePrice')}</span><strong>${formatMoney(car.salePrice)}</strong>`
      : `<span>${t('book.tabBuy')}</span>`;
  }

  function setBookMode(mode) {
    state.bookMode = mode;
    const tabs = document.getElementById('bookTabs');
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    positionSegPill(tabs);

    const rentForm = document.getElementById('rentForm');
    const buyForm = document.getElementById('buyForm');
    const rentExtra = document.getElementById('rentExtra');
    const rentExtraFields = document.getElementById('rentExtraFields');
    const diffCheck = document.getElementById('diffReturn');

    rentForm.hidden = mode !== 'rent';
    buyForm.hidden = mode !== 'buy';
    rentExtra.hidden = mode !== 'rent';
    rentExtraFields.hidden = mode !== 'rent' || !diffCheck.checked;
  }

  function prefillBooking(carId, mode, requestType) {
    setBookMode(mode);
    if (mode === 'rent') {
      document.getElementById('rentCar').value = carId;
      updateRentSummary();
    } else {
      document.getElementById('buyCar').value = carId;
      if (requestType) document.getElementById('buyRequest').value = requestType;
      updateBuySummary();
    }
    const target = document.getElementById('reservation');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        const nameInput = document.getElementById(mode === 'rent' ? 'rentName' : 'buyName');
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 450);
    }
  }

  function initHomeBooking() {
    const tabs = document.getElementById('bookTabs');
    if (!tabs) return;

    tabs.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => setBookMode(btn.dataset.mode));
    });

    const diffCheck = document.getElementById('diffReturn');
    const extraFields = document.getElementById('rentExtraFields');
    diffCheck.addEventListener('change', () => {
      extraFields.hidden = !diffCheck.checked;
    });

    ['rentCar', 'rentStart', 'rentStartTime', 'rentEnd', 'rentEndTime'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => {
        el.closest('.field')?.classList.remove('is-invalid');
        updateRentSummary();
      });
    });

    const buyCarEl = document.getElementById('buyCar');
    if (buyCarEl) buyCarEl.addEventListener('change', () => {
      buyCarEl.closest('.field')?.classList.remove('is-invalid');
      updateBuySummary();
    });

    ['rentName', 'buyName'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => el.closest('.field')?.classList.remove('is-invalid'));
    });

    // Submit: Rent
    document.getElementById('rentForm').addEventListener('submit', e => {
      e.preventDefault();
      const carEl = document.getElementById('rentCar');
      const startEl = document.getElementById('rentStart');
      const startTime = document.getElementById('rentStartTime').value;
      const endEl = document.getElementById('rentEnd');
      const endTime = document.getElementById('rentEndTime').value;
      const nameEl = document.getElementById('rentName');
      const pickup = document.getElementById('rentPickup').value;
      const returnLoc = diffCheck.checked ? document.getElementById('rentReturn').value : pickup;
      const phone = document.getElementById('rentPhone')?.value.trim();

      const car = CARS.find(c => c.id === carEl.value);
      const calc = calcRental(car, startEl.value, startTime, endEl.value, endTime);

      let valid = true;
      if (!car) { carEl.closest('.field').classList.add('is-invalid'); valid = false; }
      if (!calc || calc.invalid) { endEl.closest('.field').classList.add('is-invalid'); valid = false; }
      if (!nameEl.value.trim()) { nameEl.closest('.field').classList.add('is-invalid'); valid = false; }
      if (!valid) return;

      const dLabel = t(calc.days > 1 ? 'book.daysPl' : 'book.days', { n: calc.days });
      const lines = [
        t('wa.rentIntro'),
        `• ${t('wa.car')} : ${car.brand} ${car.model}`,
        `• ${t('wa.pickup')} : ${locLabel(pickup)} — ${startEl.value} (${startTime})`,
        `• ${t('wa.return')} : ${locLabel(returnLoc)} — ${endEl.value} (${endTime})`,
        `• ${t('wa.duration')} : ${dLabel}${calc.total ? ` (${t('wa.estimate')} : ${formatMoney(calc.total)})` : ''}`,
        `• ${t('wa.name')} : ${nameEl.value.trim()}`
      ];
      if (phone) lines.push(`• ${t('wa.phone')} : ${phone}`);
      lines.push('', t('wa.thanks'));

      openWhatsApp(lines.join('\n'));
    });

    // Submit: Buy
    document.getElementById('buyForm').addEventListener('submit', e => {
      e.preventDefault();
      const carEl = document.getElementById('buyCar');
      const reqEl = document.getElementById('buyRequest');
      const nameEl = document.getElementById('buyName');
      const phone = document.getElementById('buyPhone').value.trim();

      const car = CARS.find(c => c.id === carEl.value);
      let valid = true;
      if (!car) { carEl.closest('.field').classList.add('is-invalid'); valid = false; }
      if (!nameEl.value.trim()) { nameEl.closest('.field').classList.add('is-invalid'); valid = false; }
      if (!valid) return;

      const reqLabel = reqEl.options[reqEl.selectedIndex].textContent;
      const lines = [
        t('wa.buyIntro'),
        `• ${t('wa.car')} : ${car.brand} ${car.model} (${car.year})`,
        `• ${t('wa.price')} : ${formatMoney(car.salePrice)}`,
        `• ${t('wa.request')} : ${reqLabel}`,
        `• ${t('wa.name')} : ${nameEl.value.trim()}`
      ];
      if (phone) lines.push(`• ${t('wa.phone')} : ${phone}`);
      lines.push('', t('wa.thanks'));

      openWhatsApp(lines.join('\n'));
    });
  }

  /* ---------- Home: Filters ---------- */
  function initFilters() {
    const modeGroup = document.getElementById('modeFilter');
    if (modeGroup) {
      modeGroup.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          state.filterMode = btn.dataset.filterMode;
          modeGroup.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
          positionSegPill(modeGroup);
          renderFleet();
        });
      });
    }

    document.querySelectorAll('[data-filter-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.filterCat = btn.dataset.filterCat;
        document.querySelectorAll('[data-filter-cat]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderFleet();
      });
    });
  }

  /* ---------- Detail page ---------- */
  function renderDetailPage() {
    const root = document.getElementById('detailRoot');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const car = CARS.find(c => c.id === params.get('id'));

    if (!car) {
      root.innerHTML = `
        <div class="container not-found">
          <div>
            <h1 class="h2">${t('detail.notFound')}</h1>
            <p style="margin-top:24px"><a href="index.html#flotte" class="btn btn-primary">${t('detail.back')}</a></p>
          </div>
        </div>
      `;
      return;
    }

    document.title = `${car.brand} ${car.model} — Mr BENZ`;

    const isRent = car.modes.includes('rent');
    const isSale = car.modes.includes('sale');
    const both = isRent && isSale;
    const activeMode = isRent ? 'rent' : 'buy';

    const badges = [];
    if (isRent) badges.push(`<span class="badge">${t('card.rent')}</span>`);
    if (isSale) badges.push(`<span class="badge badge-sale">${t('card.sale')}</span>`);

    const similar = CARS.filter(c => c.id !== car.id && (c.category === car.category || c.brand === car.brand)).slice(0, 3);

    root.innerHTML = `
      <article class="detail">
        <div class="container">
          <a href="index.html#flotte" class="crumb">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
            <span>${t('detail.back')}</span>
          </a>

          <div class="detail-head">
            <div>
              <span class="eyebrow">${car.brand} · ${car.year}</span>
              <h1 class="h2" style="margin-top:14px">${car.model}</h1>
            </div>
            <div class="badge-group">${badges.join('')}</div>
          </div>

          <div class="detail-media">
            <img src="${car.img}" alt="${car.brand} ${car.model}" width="1600" height="686">
          </div>

          <dl class="spec-strip">
            <div><dt>${t('detail.power')}</dt><dd>${car.hp}<small>${t('spec.hp')}</small></dd></div>
            <div><dt>${t('detail.accel')}</dt><dd>${car.accel}<small>s</small></dd></div>
            <div><dt>${t('detail.fuel')}</dt><dd>${t('fuel.' + car.fuel)}</dd></div>
            <div><dt>${t('detail.seats')}</dt><dd>${car.seats}</dd></div>
          </dl>

          <div class="detail-body">
            <div class="detail-main">
              <section>
                <h2>${t('detail.overview')}</h2>
                <p class="big">${car.desc[state.lang]}</p>
              </section>

              <section>
                <h2>${t('detail.specs')}</h2>
                <dl class="spec-table">
                  <div><dt>${t('detail.year')}</dt><dd>${car.year}</dd></div>
                  <div><dt>${t('detail.gearbox')}</dt><dd>${t('spec.auto')}</dd></div>
                  <div><dt>${t('detail.power')}</dt><dd>${car.hp} ${t('spec.hp')}</dd></div>
                  <div><dt>${t('detail.accel')}</dt><dd>${car.accel} s</dd></div>
                  <div><dt>${t('detail.fuel')}</dt><dd>${t('fuel.' + car.fuel)}</dd></div>
                  <div><dt>${t('detail.seats')}</dt><dd>${car.seats}</dd></div>
                  ${isRent ? `<div><dt>${t('detail.deposit')}</dt><dd>${formatMoney(car.deposit)}</dd></div>` : ''}
                  ${isRent ? `<div><dt>${t('detail.km')}</dt><dd>${car.km} km</dd></div>` : ''}
                  ${isSale ? `<div><dt>${t('detail.mileage')}</dt><dd>${formatKm(car.mileage)}</dd></div>` : ''}
                </dl>
              </section>

              ${isRent ? `
              <section>
                <h2>${t('detail.pricing')}</h2>
                <div class="rates">
                  <div><span>${t('detail.day')}</span><strong>${formatMoney(car.priceDay)}</strong></div>
                  <div><span>${t('detail.week')}</span><strong>${formatMoney(car.priceWeek)}</strong></div>
                  <div><span>${t('detail.month')}</span><strong>${formatMoney(car.priceMonth)}</strong></div>
                </div>
              </section>
              ` : ''}

              <section>
                <h2>${t('detail.included')}</h2>
                <ul class="included">
                  <li>${CHECK_ICON}<span>${t('detail.inc1')}</span></li>
                  <li>${CHECK_ICON}<span>${t('detail.inc2')}</span></li>
                  <li>${CHECK_ICON}<span>${t('detail.inc3')}</span></li>
                  <li>${CHECK_ICON}<span>${t('detail.inc4')}</span></li>
                </ul>
              </section>
            </div>

            <aside class="aside" id="asideBooking">
              <div class="aside-card">
                ${both ? `
                <div class="seg" role="tablist" id="detailTabs">
                  <span class="seg-pill" aria-hidden="true"></span>
                  <button type="button" role="tab" aria-selected="true" data-dmode="rent">${t('book.tabRent')}</button>
                  <button type="button" role="tab" aria-selected="false" data-dmode="buy">${t('book.tabBuy')}</button>
                </div>
                ` : ''}

                <div class="aside-price" id="asidePrice"></div>

                <form id="detailForm" novalidate style="display:grid;gap:16px">
                  <div class="aside-form" id="asideFields"></div>
                  <div class="aside-summary tabular" id="asideSummary"></div>
                  <button type="submit" class="btn btn-wa btn-block">
                    ${WA_ICON}
                    <span id="asideBtnLabel"></span>
                  </button>
                  <p class="booking-note">${t('book.note')}</p>
                </form>
              </div>
            </aside>
          </div>
        </div>
      </article>

      <hr class="divider">

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div><h2 class="h2">${t('detail.similar')}</h2></div>
          </div>
          <div class="car-grid">${similar.map((c, i) => carCardHTML(c, i)).join('')}</div>
        </div>
      </section>
    `;

    // Wire aside form
    let currentMode = activeMode;
    const renderAside = () => {
      const priceEl = document.getElementById('asidePrice');
      const fieldsEl = document.getElementById('asideFields');
      const btnLabel = document.getElementById('asideBtnLabel');

      if (currentMode === 'rent') {
        priceEl.innerHTML = `<strong>${formatMoney(car.priceDay)}</strong><span>${t('card.perDay')}</span>`;
        btnLabel.textContent = t('book.submit');
        const today = new Date();
        fieldsEl.innerHTML = `
          <div class="field has-select">
            <label for="dPickup">${t('book.pickup')}</label>
            <select id="dPickup"></select>
          </div>
          <div class="field">
            <label for="dStart">${t('book.start')}</label>
            <div class="field-dt">
              <input type="date" id="dStart" min="${toISODate(today)}" value="${toISODate(addDays(today, 1))}">
              <select id="dStartTime"></select>
            </div>
          </div>
          <div class="field">
            <label for="dEnd">${t('book.end')}</label>
            <div class="field-dt">
              <input type="date" id="dEnd" min="${toISODate(addDays(today, 1))}" value="${toISODate(addDays(today, 4))}">
              <select id="dEndTime"></select>
            </div>
            <span class="err">${t('book.errDates')}</span>
          </div>
          <div class="field">
            <label for="dName">${t('book.name')}</label>
            <input type="text" id="dName" placeholder="${t('book.namePh')}" autocomplete="name" required>
            <span class="err">${t('book.errName')}</span>
          </div>
          <div class="field">
            <label for="dPhone">${t('book.phone')}</label>
            <input type="tel" id="dPhone" placeholder="+237 6 87 35 53 83" autocomplete="tel">
          </div>
        `;
        populateLocationSelect(document.getElementById('dPickup'));
        populateTimeSelect(document.getElementById('dStartTime'), '10:00');
        populateTimeSelect(document.getElementById('dEndTime'), '10:00');

        const updateSum = () => {
          const calc = calcRental(
            car,
            document.getElementById('dStart').value,
            document.getElementById('dStartTime').value,
            document.getElementById('dEnd').value,
            document.getElementById('dEndTime').value
          );
          const sumEl = document.getElementById('asideSummary');
          if (!calc || calc.invalid) {
            sumEl.innerHTML = `<span>${t('book.pickDates')}</span>`;
          } else {
            const dLabel = t(calc.days > 1 ? 'book.daysPl' : 'book.days', { n: calc.days });
            sumEl.innerHTML = `<span>${dLabel}</span><strong>≈ ${formatMoney(calc.total)}</strong>`;
          }
        };
        ['dStart', 'dStartTime', 'dEnd', 'dEndTime'].forEach(id => {
          document.getElementById(id).addEventListener('change', () => {
            document.getElementById('dEnd').closest('.field').classList.remove('is-invalid');
            updateSum();
          });
        });
        updateSum();
      } else {
        priceEl.innerHTML = `<strong>${formatMoney(car.salePrice)}</strong><span>${t('detail.warranty')}</span>`;
        btnLabel.textContent = t('book.submitBuy');
        fieldsEl.innerHTML = `
          <div class="field has-select">
            <label for="dReq">${t('book.request')}</label>
            <select id="dReq">
              <option value="test">${t('book.reqTest')}</option>
              <option value="offer">${t('book.reqOffer')}</option>
              <option value="info">${t('book.reqInfo')}</option>
              <option value="trade">${t('book.reqTrade')}</option>
            </select>
          </div>
          <div class="field">
            <label for="dName">${t('book.name')}</label>
            <input type="text" id="dName" placeholder="${t('book.namePh')}" autocomplete="name" required>
            <span class="err">${t('book.errName')}</span>
          </div>
          <div class="field">
            <label for="dPhone">${t('book.phone')}</label>
            <input type="tel" id="dPhone" placeholder="+237 6 87 35 53 83" autocomplete="tel">
          </div>
        `;
        document.getElementById('asideSummary').innerHTML = '';
      }

      document.getElementById('dName').addEventListener('input', e => {
        e.target.closest('.field').classList.remove('is-invalid');
      });
    };

    renderAside();

    const dTabs = document.getElementById('detailTabs');
    if (dTabs) {
      requestAnimationFrame(() => positionSegPill(dTabs));
      dTabs.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          currentMode = btn.dataset.dmode;
          dTabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
          positionSegPill(dTabs);
          renderAside();
        });
      });
    }

    document.getElementById('detailForm').addEventListener('submit', e => {
      e.preventDefault();
      const nameEl = document.getElementById('dName');
      const phone = document.getElementById('dPhone').value.trim();
      if (!nameEl.value.trim()) {
        nameEl.closest('.field').classList.add('is-invalid');
        return;
      }

      if (currentMode === 'rent') {
        const startEl = document.getElementById('dStart');
        const endEl = document.getElementById('dEnd');
        const startTime = document.getElementById('dStartTime').value;
        const endTime = document.getElementById('dEndTime').value;
        const pickup = document.getElementById('dPickup').value;
        const calc = calcRental(car, startEl.value, startTime, endEl.value, endTime);
        if (!calc || calc.invalid) {
          endEl.closest('.field').classList.add('is-invalid');
          return;
        }
        const dLabel = t(calc.days > 1 ? 'book.daysPl' : 'book.days', { n: calc.days });
        const lines = [
          t('wa.rentIntro'),
          `• ${t('wa.car')} : ${car.brand} ${car.model}`,
          `• ${t('wa.pickup')} : ${locLabel(pickup)} — ${startEl.value} (${startTime})`,
          `• ${t('wa.return')} : ${locLabel(pickup)} — ${endEl.value} (${endTime})`,
          `• ${t('wa.duration')} : ${dLabel} (${t('wa.estimate')} : ${formatMoney(calc.total)})`,
          `• ${t('wa.name')} : ${nameEl.value.trim()}`
        ];
        if (phone) lines.push(`• ${t('wa.phone')} : ${phone}`);
        lines.push('', t('wa.thanks'));
        openWhatsApp(lines.join('\n'));
      } else {
        const reqEl = document.getElementById('dReq');
        const reqLabel = reqEl.options[reqEl.selectedIndex].textContent;
        const lines = [
          t('wa.buyIntro'),
          `• ${t('wa.car')} : ${car.brand} ${car.model} (${car.year})`,
          `• ${t('wa.price')} : ${formatMoney(car.salePrice)}`,
          `• ${t('wa.request')} : ${reqLabel}`,
          `• ${t('wa.name')} : ${nameEl.value.trim()}`
        ];
        if (phone) lines.push(`• ${t('wa.phone')} : ${phone}`);
        lines.push('', t('wa.thanks'));
        openWhatsApp(lines.join('\n'));
      }
    });

    // Quick book on similar cards links to their detail page
    root.querySelectorAll('[data-quick-book]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.location.href = `vehicule.html?id=${btn.dataset.quickBook}#asideBooking`;
      });
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initChrome();
    if (document.body.dataset.page !== 'detail') {
      initHeroSwitcher();
      initHomeBooking();
      initFilters();
    }
    applyI18n();
    observeReveals(document);
  });
})();
