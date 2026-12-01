const sites = window.SITES || [];
const gallery = document.querySelector('#gallery');
const emptyState = document.querySelector('#empty-state');
const searchInput = document.querySelector('#search');
const sortSelect = document.querySelector('#sort');
const resultCount = document.querySelector('#result-count');
const filterButtons = [...document.querySelectorAll('.filter-button')];
const languageButtons = [...document.querySelectorAll('.language-button')];
const loadMoreWrap = document.querySelector('#load-more-wrap');
const loadMoreButton = document.querySelector('#load-more');

const PAGE_SIZE = 50;
const TEXT = {
  ja: {
    title: 'KG-NINJA Pages Gallery',
    metaDescription: 'KG-NINJAのGitHub Pagesサイトを、録画スクリーンショット付きで一覧できるギャラリー',
    navAria: '外部リンク',
    brandAria: 'KG-NINJA Pages Gallery home',
    languageAria: '表示言語',
    heroEyebrow: 'Recorded site archive',
    heroTitle: '録画スクリーンショット<br>でたどる<br><span>GitHub Pagesギャラリー</span>',
    heroLede: 'KG-NINJAの公開サイトを録画順に並べ、各カードから実際のGitHub Pagesへ移動できます。',
    statsAria: 'ギャラリー統計',
    statTotal: 'サイト',
    statRecorded: '録画スクショ',
    statIssues: '既知の問題',
    controlsAria: 'ギャラリー操作',
    searchLabel: '検索',
    searchPlaceholder: 'サイト名・解説で検索…',
    filterAria: '表示フィルター',
    filters: { all: 'すべて', recorded: '録画あり', issues: '問題あり', unavailable: '未録画' },
    sortLabel: '並び順',
    sortOrder: '録画順',
    sortName: '名前順',
    resultCount: (shown, total, all) => `${shown}件を表示 / 一致${total}件 / 全${all}件`,
    galleryAria: 'サイト一覧',
    emptyTitle: '見つかりませんでした',
    emptyBody: '検索条件またはフィルターを変更してください。',
    loadMore: (remaining) => `さらに表示（残り${remaining}件）`,
    footer: '録画した操作動画からキャプチャしたスクリーンショットです。各カードは公開中のGitHub Pagesへリンクしています。',
    badges: { unavailable: '404 / 未録画', issue: '既知の問題', ok: '録画あり' },
    issuePrefix: '録画時メモ: ',
    unavailableNote: 'Pages URLは見つかりましたが、録画時点では404だったためスクリーンショットはありません。',
    screenshotAlt: (repo) => `${repo}の録画スクリーンショット`,
    openPagesAria: (repo) => `${repo}のGitHub Pagesを開く`,
    openPages: 'Pagesを開く ↗',
    repository: 'Repository',
    noRecording: '録画なし',
    previewPlay: (repo) => `${repo}のプレビューを再生`,
    previewStop: (repo) => `${repo}のプレビューを停止`
  },
  en: {
    title: 'KG-NINJA Pages Gallery',
    metaDescription: 'A gallery of KGNINJA GitHub Pages sites with screenshots from recorded walkthroughs',
    navAria: 'External links',
    brandAria: 'KG-NINJA Pages Gallery home',
    languageAria: 'Display language',
    heroEyebrow: 'Recorded site archive',
    heroTitle: 'Explore recorded<br>screenshots of<br><span>GitHub Pages sites</span>',
    heroLede: 'Browse KGNINJA public sites in recording order, then open each live GitHub Pages deployment from its card.',
    statsAria: 'Gallery statistics',
    statTotal: 'Sites',
    statRecorded: 'Recorded shots',
    statIssues: 'Known issues',
    controlsAria: 'Gallery controls',
    searchLabel: 'Search',
    searchPlaceholder: 'Search names or descriptions…',
    filterAria: 'Display filters',
    filters: { all: 'All', recorded: 'Recorded', issues: 'Issues', unavailable: 'Not recorded' },
    sortLabel: 'Sort',
    sortOrder: 'Recording order',
    sortName: 'Name',
    resultCount: (shown, total, all) => `Showing ${shown} of ${total} matches (${all} total)`,
    galleryAria: 'Site list',
    emptyTitle: 'No results found',
    emptyBody: 'Change the search or filters.',
    loadMore: (remaining) => `Show more (${remaining} remaining)`,
    footer: 'Screenshots were captured from the recorded walkthrough videos. Cards link to the live GitHub Pages deployments.',
    badges: { unavailable: '404 / not recorded', issue: 'Known issue', ok: 'Recorded' },
    issuePrefix: 'Recording note: ',
    unavailableNote: 'The Pages URL was found, but it returned 404 when recorded, so no screenshot is available.',
    screenshotAlt: (repo) => `Recorded screenshot of ${repo}`,
    openPagesAria: (repo) => `Open the GitHub Pages site for ${repo}`,
    openPages: 'Open Pages ↗',
    repository: 'Repository',
    noRecording: 'No recording',
    previewPlay: (repo) => `Play the preview for ${repo}`,
    previewStop: (repo) => `Stop the preview for ${repo}`
  }
};

let activeFilter = 'all';
let visibleCount = PAGE_SIZE;

function readStoredLanguage() {
  try {
    return localStorage.getItem('gallery-language');
  } catch {
    return null;
  }
}

function writeStoredLanguage(language) {
  try {
    localStorage.setItem('gallery-language', language);
  } catch {
    // Language switching still works for the current page when storage is unavailable.
  }
}

const storedLanguage = readStoredLanguage();
let currentLanguage = storedLanguage || ((navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'ja');

function t() {
  return TEXT[currentLanguage];
}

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

function descriptionFor(site) {
  return currentLanguage === 'en'
    ? site.description_en || site.description || ''
    : site.description || '';
}

function filteredSites() {
  const query = searchInput.value.trim().toLowerCase();
  const rows = sites.filter((site) => {
    const searchable = `${site.repo} ${site.description || ''} ${site.description_en || ''}`.toLowerCase();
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
  return t().badges[statusFor(site)];
}

function cardHtml(site) {
  const status = statusFor(site);
  const githubUrl = `https://github.com/KG-NINJA/${encodeURIComponent(site.repo)}`;
  const shot = site.screenshot
    ? `<img src="${site.screenshot}" alt="${escapeHtml(t().screenshotAlt(site.repo))}" loading="lazy" decoding="async" fetchpriority="low">`
    : `<div class="placeholder-shot" aria-label="${escapeHtml(t().noRecording)}">404</div>`;
  const previewVideo = site.preview
    ? `<video class="preview-video" data-src="${site.preview}" preload="none" muted loop playsinline disablepictureinpicture aria-hidden="true"></video>`
    : '';
  const previewToggle = site.preview
    ? `<button class="preview-toggle" type="button" aria-label="${escapeHtml(t().previewPlay(site.repo))}" aria-pressed="false">▶</button>`
    : '';
  const text = descriptionFor(site);
  const description = text ? `<p class="card-description">${escapeHtml(text)}</p>` : '';
  const issue = site.issue ? `<p class="issue-note">${escapeHtml(t().issuePrefix + site.issue)}</p>` : '';
  const unavailable = status === 'unavailable'
    ? `<p class="unavailable-note">${escapeHtml(t().unavailableNote)}</p>`
    : '';
  return `
    <article class="card" data-repo="${escapeHtml(site.repo.toLowerCase())}" data-repo-name="${escapeHtml(site.repo)}">
      <div class="card-media">
        ${shot}${previewVideo}
        <a class="media-link" href="${site.pages_url}" target="_blank" rel="noopener" aria-label="${escapeHtml(t().openPagesAria(site.repo))}"></a>
        ${previewToggle}
        <span class="order-badge">#${String(site.order).padStart(3, '0')}</span>
        <span class="status-badge ${status === 'ok' ? '' : status}">${escapeHtml(badgeLabel(site))}</span>
      </div>
      <div class="card-body">
        <div class="card-title-row"><h2>${escapeHtml(site.repo)}</h2></div>
        ${description}${issue}${unavailable}
        <div class="card-actions">
          <a class="action-link primary" href="${site.pages_url}" target="_blank" rel="noopener">${escapeHtml(t().openPages)}</a>
          <a class="action-link secondary" href="${githubUrl}" target="_blank" rel="noopener">${escapeHtml(t().repository)}</a>
        </div>
      </div>
    </article>`;
}

function renderStats() {
  document.querySelector('#stat-total').textContent = sites.length;
  document.querySelector('#stat-recorded').textContent = sites.filter((site) => site.screenshot).length;
  document.querySelector('#stat-issues').textContent = sites.filter((site) => site.issue || !site.loads).length;
}

function applyLanguage() {
  const text = t();
  document.documentElement.lang = currentLanguage;
  document.title = text.title;
  document.querySelector('meta[name="description"]').setAttribute('content', text.metaDescription);
  document.querySelector('.topbar').setAttribute('aria-label', text.navAria);
  document.querySelector('.brand').setAttribute('aria-label', text.brandAria);
  document.querySelector('.language-switch').setAttribute('aria-label', text.languageAria);
  document.querySelector('#hero-eyebrow').textContent = text.heroEyebrow;
  document.querySelector('#hero-title').innerHTML = text.heroTitle;
  document.querySelector('#hero-lede').textContent = text.heroLede;
  document.querySelector('#hero-stats').setAttribute('aria-label', text.statsAria);
  document.querySelector('#stat-total-label').textContent = text.statTotal;
  document.querySelector('#stat-recorded-label').textContent = text.statRecorded;
  document.querySelector('#stat-issues-label').textContent = text.statIssues;
  document.querySelector('#controls').setAttribute('aria-label', text.controlsAria);
  document.querySelector('#search-label').textContent = text.searchLabel;
  searchInput.placeholder = text.searchPlaceholder;
  document.querySelector('#filter-group').setAttribute('aria-label', text.filterAria);
  filterButtons.forEach((button) => {
    button.textContent = text.filters[button.dataset.filter];
  });
  document.querySelector('#sort-label').textContent = text.sortLabel;
  document.querySelector('#sort-order-option').textContent = text.sortOrder;
  document.querySelector('#sort-name-option').textContent = text.sortName;
  gallery.setAttribute('aria-label', text.galleryAria);
  document.querySelector('#empty-title').textContent = text.emptyTitle;
  document.querySelector('#empty-body').textContent = text.emptyBody;
  document.querySelector('#footer-note').textContent = text.footer;
  languageButtons.forEach((button) => {
    const active = button.dataset.lang === currentLanguage;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function bindPreviewPlayback(fragment) {
  fragment.querySelectorAll('.card-media').forEach((media) => {
    const video = media.querySelector('video[data-src]');
    if (!video) return;
    const toggle = media.querySelector('.preview-toggle');
    let hovered = false;
    let focused = false;
    let manuallyActive = false;
    let wantsPreview = false;
    const hoverIsUnavailable = () => window.matchMedia('(hover: none)').matches;
    const syncToggle = () => {
      if (!toggle) return;
      const repo = media.closest('.card')?.dataset.repoName || '';
      toggle.textContent = manuallyActive ? '■' : '▶';
      toggle.setAttribute('aria-pressed', String(manuallyActive));
      toggle.setAttribute('aria-label', manuallyActive ? t().previewStop(repo) : t().previewPlay(repo));
    };
    const startPreview = () => {
      if (!video.src) video.src = video.dataset.src;
      video.play()
        .then(() => {
          if (wantsPreview) media.classList.add('preview-active');
        })
        .catch(() => {});
    };
    const stopPreview = () => {
      video.pause();
      media.classList.remove('preview-active');
    };
    const updatePreview = () => {
      wantsPreview = manuallyActive || ((hovered || focused) && !hoverIsUnavailable());
      if (wantsPreview) startPreview();
      else stopPreview();
    };
    toggle?.addEventListener('click', () => {
      manuallyActive = !manuallyActive;
      syncToggle();
      updatePreview();
    });
    media.addEventListener('mouseenter', () => {
      hovered = true;
      updatePreview();
    });
    media.addEventListener('mouseleave', () => {
      hovered = false;
      updatePreview();
    });
    media.addEventListener('focusin', (event) => {
      focused = event.target.matches(':focus-visible');
      updatePreview();
    });
    media.addEventListener('focusout', () => {
      focused = false;
      updatePreview();
    });
  });
}

function render(from = 0) {
  const rows = filteredSites();
  const shown = Math.min(visibleCount, rows.length);
  const template = document.createElement('template');
  template.innerHTML = rows.slice(from, shown).map(cardHtml).join('');
  bindPreviewPlayback(template.content);
  if (from === 0) gallery.replaceChildren(template.content);
  else gallery.append(template.content);
  emptyState.hidden = rows.length > 0;
  const remaining = rows.length - shown;
  loadMoreWrap.hidden = remaining === 0;
  loadMoreButton.textContent = t().loadMore(remaining);
  resultCount.textContent = t().resultCount(shown, rows.length, sites.length);
}

function resetAndRender() {
  visibleCount = PAGE_SIZE;
  render();
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle('active', item === button));
    resetAndRender();
  });
});
languageButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentLanguage = button.dataset.lang;
    writeStoredLanguage(currentLanguage);
    applyLanguage();
    render();
  });
});
let loadMoreUsedKeyboard = false;
loadMoreButton.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') loadMoreUsedKeyboard = true;
});
loadMoreButton.addEventListener('click', (event) => {
  const shouldMoveFocus = loadMoreUsedKeyboard || event.detail === 0;
  loadMoreUsedKeyboard = false;
  const previousVisibleCount = visibleCount;
  visibleCount += PAGE_SIZE;
  render(previousVisibleCount);
  if (!shouldMoveFocus) return;
  const firstNewCard = gallery.children[previousVisibleCount];
  firstNewCard?.querySelector('.media-link')?.focus();
});
searchInput.addEventListener('input', resetAndRender);
sortSelect.addEventListener('change', resetAndRender);

applyLanguage();
renderStats();
render();
