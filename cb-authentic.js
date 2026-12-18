(() => {
  const CL_DISCOUNTS = {
    "Рубиновый кейс": 1600, "Зеленые скины": 100, "Синие скины": 200,
    "Красные скины": 330, "Инь и Янь": 555, "AK-47 всем": 480,
    "StatTrak™ Elite": 599, "Армейское оружие": 60, "Нож - смерть близко": 1200,
    "Horizon - ножи из будущего": 1200, "Убийца нубов": 89, "Киберпанк": 115,
    "Градиент": 400, "Кейс «Змеиный укус»": 159, "Кейс «Разлом»": 199,
    "Запретная зона": 150, "Тёмный кейс": 99, "Фальшион": 99,
    "Операция «Дикое пламя»": 99, "Операция «Прорыв»": 99,
    "Хромированный кейс #2": 99, "Хромированный кейс": 99
  };

  const CL_LIMITED = {
    "Гейша": "540 из 1999", "Сэнсей": "351 из 1200", "Футурама": "31 из 950",
    "Истребитель демонов": "0 из 800", "Monesy": "99 из 700", "Donk": "0 из 650",
    "Нож - смерть близко": "253 из 530", "Horizon - ножи из будущего": "400 из 600",
    "Кейс Superman": "0 из 550", "Убийца нубов": "670 из 750", "Киберпанк": "0 из 800",
    "Stray": "0 из 700", "Наруто": "504 из 700", "S1mple": "152 из 550",
    "Крид": "360 из 800", "Один выстрел, один труп": "103 из 500", "Градиент": "383 из 700"
  };

  function enhanceCards() {
    document.querySelectorAll('.case').forEach(card => {
      if (card.dataset.clEnhanced) return;
      const titleEl = card.querySelector('h3');
      const priceEl = card.querySelector('.price');
      const metaEl = card.querySelector('.case-meta');
      if (!titleEl || !priceEl) return;
      const name = titleEl.textContent.trim();
      card.dataset.clEnhanced = '1';

      if (CL_LIMITED[name] && metaEl) {
        metaEl.insertAdjacentHTML('beforeend', ` <span class="cb-limited-tag">${CL_LIMITED[name]}</span>`);
      }
      if (CL_DISCOUNTS[name]) {
        const oldVal = CL_DISCOUNTS[name];
        const curText = priceEl.textContent.trim();
        if (!curText.startsWith(String(oldVal))) {
          priceEl.innerHTML = `<span class="cb-old-price">${oldVal}</span>${curText}`;
        }
      }
      const catSection = card.closest('.grid')?.previousElementSibling?.textContent || '';
      if (/бонусн/i.test(catSection) && !/bcn/i.test(priceEl.textContent)) {
        priceEl.textContent = priceEl.textContent.replace(/VC|₽/g, '').trim() + ' BCN';
      }
    });
  }
  function initAuthenticCL() {
    const topHeader = document.querySelector('header.top');
    if (!topHeader || document.getElementById('cbLiveBar')) return;

    const liveBar = document.createElement('div');
    liveBar.id = 'cbLiveBar';
    liveBar.className = 'cb-live-bar';
    liveBar.innerHTML = `
      <div class="cb-live-controls">
        <div class="cb-live-badge">LIVE ДРОП</div>
        <div class="cb-live-filters">
          <button type="button" class="active" data-live-mode="all">ВСЕ</button>
          <button type="button" data-live-mode="top">ТОП</button>
        </div>
      </div>
      <div class="cb-live-track" id="cbLiveTrack"></div>`;
    topHeader.parentNode.insertBefore(liveBar, topHeader);

    const menuBtn = topHeader.querySelector('.menu-btn');
    const walletBox = document.createElement('div');
    walletBox.className = 'cb-header-wallet';
    walletBox.innerHTML = `
      <div class="cb-header-bal-info"><small>Баланс</small><b id="cbHeaderBalanceText">0 VC</b></div>
      <button type="button" class="cb-deposit-btn" id="cbHeaderDepositBtn">+ Пополнить</button>`;
    if (menuBtn) topHeader.insertBefore(walletBox, menuBtn);
    else topHeader.appendChild(walletBox);

    const syncBalance = () => {
      const rawBal = document.getElementById('balance')?.textContent?.trim() || '0';
      const target = document.getElementById('cbHeaderBalanceText');
      if (target) target.textContent = rawBal + ' VC';
    };
    syncBalance();
    setInterval(syncBalance, 500);

    const activatePromo = (defaultCode = '') => {
      const promo = prompt('Введите промокод (например: COMET-14):', defaultCode);
      if (!promo) return;
      const code = promo.trim().toUpperCase();
      if (code === 'COMET-14' || code === 'CASE2026' || code === 'START500') {
        const key = 'cb_promo_used_' + code;
        if (localStorage.getItem(key)) {
          if (typeof showToast === 'function') showToast('Промокод ' + code + ' уже использован!');
          return;
        }
        localStorage.setItem(key, '1');
        if (typeof state !== 'undefined') {
          state.balance = (Number(state.balance) || 0) + 500;
          if (typeof save === 'function') save();
          if (typeof renderInventory === 'function') renderInventory();
          syncBalance();
          if (typeof showToast === 'function') showToast('✅ Промокод ' + code + ' активирован! +500 VC на счёт');
        }
      } else {
        if (typeof showToast === 'function') showToast('❌ Неверный код. Попробуйте COMET-14');
      }
    };

    document.getElementById('cbHeaderDepositBtn')?.addEventListener('click', () => activatePromo('COMET-14'));

    const casesSection = document.getElementById('cases');
    if (casesSection && !document.getElementById('cbClPromoBanner')) {
      const banner = document.createElement('div');
      banner.id = 'cbClPromoBanner';
      banner.className = 'cb-cl-promo';
      banner.innerHTML = `
        <div class="cb-cl-promo-left">
          <div class="cb-cl-promo-pct">+14%</div>
          <div><div style="font-weight:900;font-size:16px;color:#fff">НА СЧЕТ</div><div class="cb-cl-promo-sub">БОНУС ПРИ АКТИВАЦИИ КОДА</div></div>
        </div>
        <div class="cb-cl-promo-box"><small>ОСТАЛОСЬ ВРЕМЕНИ:</small><b id="cbPromoTimer">00:25:49</b></div>
        <div class="cb-cl-promo-box"><small>ПРОМОКОД:</small><b class="cb-cl-promo-code" id="cbPromoCodeBtn">COMET-14</b></div>`;
      casesSection.insertBefore(banner, casesSection.firstChild);
      document.getElementById('cbPromoCodeBtn')?.addEventListener('click', () => activatePromo('COMET-14'));

      let secondsLeft = 25 * 60 + 49;
      setInterval(() => {
        secondsLeft = secondsLeft > 0 ? secondsLeft - 1 : 25 * 60 + 49;
        const h = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
        const m = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
        const s = String(secondsLeft % 60).padStart(2, '0');
        const timerEl = document.getElementById('cbPromoTimer');
        if (timerEl) timerEl.textContent = `${h}:${m}:${s}`;
      }, 1000);
    }

    const track = document.getElementById('cbLiveTrack');
    let liveMode = 'all';
    liveBar.querySelectorAll('[data-live-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        liveMode = btn.dataset.liveMode;
        liveBar.querySelectorAll('[data-live-mode]').forEach(b => b.classList.toggle('active', b === btn));
        track.innerHTML = '';
        for (let i = 0; i < 12; i++) pushLiveDrop(false);
      });
    });

    function getDropsPool() {
      const cat = Array.isArray(window.CASE_CATALOG) ? window.CASE_CATALOG : [];
      const list = [];
      cat.forEach(c => {
        if (!Array.isArray(c.items)) return;
        c.items.forEach(it => {
          const price = Number(it[2]) || 0;
          if (liveMode === 'top' && price < 500) return;
          if (it[4]) {
            const parts = String(it[0]).split('|');
            list.push({
              caseName: Math.random() < 0.25 ? 'Апгрейд' : c.name,
              realCase: c.name,
              weapon: (parts[0] || '').trim(),
              skin: (parts[1] || 'Стандарт').trim(),
              price,
              color: it[3] || '#4b89dc',
              image: it[4]
            });
          }
        });
      });
      return list;
    }

    function pushLiveDrop(animate = true) {
      const pool = getDropsPool();
      if (!pool.length || !track) return;
      const drop = pool[Math.floor(Math.random() * pool.length)];
      const el = document.createElement('div');
      el.className = 'cb-live-item';
      if (!animate) el.style.animation = 'none';
      el.style.setProperty('--drop-color', drop.price >= 5000 ? '#ffd700' : (drop.price >= 1000 ? '#eb4b4b' : drop.color));
      el.innerHTML = `<img src="${drop.image}" alt="" loading="lazy"><div class="cb-live-meta"><span class="cb-live-weapon">${drop.weapon}</span><span class="cb-live-skin">${drop.skin}</span><span class="cb-live-source">${drop.caseName}</span></div>`;
      el.addEventListener('click', () => {
        if (drop.caseName === 'Апгрейд') document.querySelector('[data-page="upgrade"]')?.click();
        else if (typeof openCaseDetail === 'function') openCaseDetail(drop.realCase);
      });
      track.insertBefore(el, track.firstChild);
      if (track.children.length > 16) track.removeChild(track.lastChild);
    }

    for (let i = 0; i < 12; i++) pushLiveDrop(false);
    setInterval(() => pushLiveDrop(true), 2600);
    enhanceCards();
    setInterval(enhanceCards, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAuthenticCL);
  else initAuthenticCL();
})();
