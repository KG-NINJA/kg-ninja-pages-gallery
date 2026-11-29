const sites = window.SITES || [];
const gallery = document.querySelector('#gallery');
const emptyState = document.querySelector('#empty-state');
const searchInput = document.querySelector('#search');
const sortSelect = document.querySelector('#sort');
const resultCount = document.querySelector('#result-count');
const filterButtons = [...document.querySelectorAll('.filter-button')];

let activeFilter = 'all';

function statusFor(site) {
  if (!site.loads) return 'unavailable';
  if (site.issue) return 'issue';
  return 'ok';
}

function matchesFilter(site) {
  const status = statusFor(site);
  if (activeFilter === 'recorded') return Boolean(site.screenshot);
  if (activeFilter === 'issues') return status === 'issue' || status === 'unavailable';
  if (activeFilter === 'unavailable') return status === 'unavailable';
  return true;
}

function filteredSites() {
  const query = searchInput.value.trim().toLowerCase();
  const rows = sites.filter((site) => {
    const searchable = `${site.repo} ${site.description || ''}`.toLowerCase();
    const matchesQuery = !query || searchable.includes(query);
    return matchesQuery && matchesFilter(site);
  });
  rows.sort((a, b) => sortSelect.value === 'name'
    ? a.repo.localeCompare(b.repo, undefined, { sensitivity: 'base' })
    : a.order - b.order);
  return rows;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[char]));
}

function badgeLabel(site) {
  const status = statusFor(site);
  if (status === 'unavailable') return '404 / 未録画';
  if (status === 'issue') return '既知の問題';
  return '録画あり';
}

function cardHtml(site) {
  const status = statusFor(site);
  const githubUrl = `https://github.com/KG-NINJA/${encodeURIComponent(site.repo)}`;
  const shot = site.screenshot
    ? `<img src="${site.screenshot}" alt="${escapeHtml(site.repo)}の録画スクリーンショット" loading="lazy" decoding="async">`
    : '<div class="placeholder-shot" aria-label="録画なし">404</div>';
  const description = site.description ? `<p class="card-description">${escapeHtml(site.description)}</p>` : '';
  const issue = site.issue ? `<p class="issue-note">録画時メモ: ${escapeHtml(site.issue)}</p>` : '';
  const unavailable = status === 'unavailable'
    ? '<p class="unavailable-note">Pages URLは見つかりましたが、録画時点では404だったためスクリーンショットはありません。</p>'
    : '';
  return `
    <article class="card" data-repo="${escapeHtml(site.repo.toLowerCase())}">
      <a class="card-media" href="${site.pages_url}" target="_blank" rel="noopener" aria-label="${escapeHtml(site.repo)}のGitHub Pagesを開く">
        ${shot}
        <span class="order-badge">#${String(site.order).padStart(3, '0')}</span>
        <span class="status-badge ${status === 'ok' ? '' : status}">${badgeLabel(site)}</span>
      </a>
      <div class="card-body">
        <div class="card-title-row"><h2>${escapeHtml(site.repo)}</h2></div>
        ${description}${issue}${unavailable}
        <div class="card-actions">
          <a class="action-link primary" href="${site.pages_url}" target="_blank" rel="noopener">Pagesを開く ↗</a>
          <a class="action-link secondary" href="${githubUrl}" target="_blank" rel="noopener">Repository</a>
        </div>
      </div>
    </article>`;
}

function renderStats() {
  document.querySelector('#stat-total').textContent = sites.length;
  document.querySelector('#stat-recorded').textContent = sites.filter((site) => site.screenshot).length;
  document.querySelector('#stat-issues').textContent = sites.filter((site) => site.issue || !site.loads).length;
}

function render() {
  const rows = filteredSites();
  gallery.innerHTML = rows.map(cardHtml).join('');
  emptyState.hidden = rows.length > 0;
  resultCount.textContent = `${rows.length}件を表示 / 全${sites.length}件`;
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle('active', item === button));
    render();
  });
});
searchInput.addEventListener('input', render);
sortSelect.addEventListener('change', render);

renderStats();
render();
