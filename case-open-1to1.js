window.__cbRenderCaseDetail = window.renderCaseDetail = function(c) {
  if (!c) return '';
  const sorted = [...(c.items || [])];
  const order = document.getElementById('detailSort')?.value || 'default';
  if (order === 'cheap') sorted.sort((a, b) => a[2] - b[2]);
  if (order === 'expensive') sorted.sort((a, b) => b[2] - a[2]);
  const fav = JSON.parse(localStorage.getItem('skebob-favs') || '[]');
  const isFav = fav.includes(c.name);
  const qty = Math.max(1, Math.min(5, Number(window.detailQty) || 1));
  const totalCost = (Number(c.price) || 0) * qty;

  return `
    <div class="detail-head cb-case-heading">
      <div>
        <div class="detail-kicker">${c.cat}</div>
        <h1>${c.name}</h1>
      </div>
      <button type="button" class="cb-detail-fav ${isFav ? 'is-fav' : ''}" onclick="toggleFav('${c.name.replace(/'/g, "\\'")}')" title="В избранное">${isFav ? '♥' : '♡'}</button>
    </div>
    <div class="cb-opening">
      <div class="cb-orbit" id="cbOrbitBox">
        <div class="cb-case-stage-preview" id="cbCaseStagePreview">
          ${window.caseArtwork ? window.caseArtwork(c) : ''}
        </div>
        <div class="cb-multi-roulette" id="cbRoulette"></div>
      </div>
      <div class="cb-qty" aria-label="Количество кейсов">
        ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${qty === n ? 'active' : ''}" onclick="setDetailQty(${n})">×${n}</button>`).join('')}
      </div>
      <div class="cb-open-actions">
        <button type="button" id="cbOpenMain" onclick="openCase('${c.name.replace(/'/g, "\\'")}', false)">ОТКРЫТЬ ЗА ${totalCost.toLocaleString('ru-RU')} VC</button>
        <button type="button" id="cbOpenFast" onclick="openCase('${c.name.replace(/'/g, "\\'")}', true)">⚡ БЫСТРО</button>
      </div>
      <div id="cbOpenResult" class="cb-open-result"></div>
    </div>
    <div class="contents-head">
      <h2>Содержимое кейса (${sorted.length})</h2>
      <select id="detailSort" onchange="refreshCaseDetail()">
        <option value="default" ${order === 'default' ? 'selected' : ''}>По умолчанию</option>
        <option value="cheap" ${order === 'cheap' ? 'selected' : ''}>Сначала дешёвые</option>
        <option value="expensive" ${order === 'expensive' ? 'selected' : ''}>Сначала дорогие</option>
      </select>
    </div>
    <div class="detail-items">
      ${sorted.map(x => `
        <div class="detail-item" style="--rarity:${x[3] || '#69758b'}">
          <div class="weapon-img">${x[4] ? `<img src="${x[4]}" alt="" loading="lazy">` : (x[1] || '🔫')}</div>
          <h3>${x[0]}</h3>
          <b>${(Number(x[2]) || 0).toLocaleString('ru-RU')} VC</b>
        </div>
      `).join('')}
    </div>
  `;
};

// Глобальный перехватчик кликов для страницы открытия кейса (работает независимо от замыканий)
document.addEventListener('click', function(e) {
  // 1. Кнопка "Назад к кейсам"
  if (e.target.closest('.detail-back')) {
    e.preventDefault();
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'cases'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  // 2. Выбор количества (×1 - ×5)
  const qtyBtn = e.target.closest('.cb-qty button');
  if (qtyBtn) {
    e.preventDefault();
    const num = parseInt(qtyBtn.textContent.replace(/\D/g, ''), 10) || 1;
    window.detailQty = Math.max(1, Math.min(5, num));
    const caseName = window.currentDetailCase;
    const c = (window.__getLiveCases ? window.__getLiveCases() : (window.__getLiveCases ? window.__getLiveCases() : (window.CASE_CATALOG || []))).find(x => x.name === caseName);
    const body = document.getElementById('caseDetailBody');
    if (c && body && window.renderCaseDetail) {
      body.innerHTML = window.renderCaseDetail(c);
    }
    return;
  }

  // 3. Кнопки "ОТКРЫТЬ" и "БЫСТРО"
  const openMain = e.target.closest('#cbOpenMain');
  const openFast = e.target.closest('#cbOpenFast');
  if (openMain || openFast) {
    e.preventDefault();
    if (typeof window.openCase === 'function' && window.currentDetailCase) {
      window.openCase(window.currentDetailCase, !!openFast);
    }
    return;
  }

  // 4. Кнопка "Продать выигрыш"
  if (e.target.closest('.sell-win')) {
    e.preventDefault();
    if (typeof window.sellCaseWins === 'function') window.sellCaseWins();
    return;
  }

  // 5. Кнопка "Ещё раз"
  if (e.target.closest('[data-open-again]')) {
    e.preventDefault();
    if (typeof window.openCaseAgain === 'function') window.openCaseAgain();
    return;
  }
});
