// DownCity Band - Song List & Repertoire
const SONGS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSdaOcRoj764JGxFgSfy_HPGJv2zDyS-kKnhguG2eu97RYYfs_Wpb6sXTPocshnfgWz3cFoYZhoZQQI/pub?gid=1215283599&single=true&output=csv';

let allSongs = [];
let activeCategory = 'all';
let searchQuery = '';

function parseSongsCSV(text) {
  return text.trim().split(/\r?\n/).map(line => {
    const cells = [];
    let cur = '', inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { cells.push(cur); cur = ''; }
      else { cur += ch; }
    }
    cells.push(cur);
    return cells;
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getBadgeLabel(category) {
  return category.toLowerCase().includes('dinner') || category.toLowerCase().includes('cocktail')
    ? 'Cocktail / Slow'
    : 'Dance / Party';
}

function renderSongs() {
  const container = document.getElementById('songs-container');
  const countEl = document.getElementById('song-count');
  if (!container) return;

  const q = searchQuery.trim().toLowerCase();

  const filtered = allSongs.filter(song => {
    const matchesCategory = activeCategory === 'all' || song.category === activeCategory;
    const matchesSearch =
      !q ||
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  if (countEl) {
    countEl.textContent = `Showing ${filtered.length} of ${allSongs.length} songs`;
  }

  if (filtered.length === 0) {
    container.innerHTML =
      '<div class="song-item"><div class="song-info"><span class="song-title">No matching songs found.</span></div></div>';
    return;
  }

  container.innerHTML = filtered
    .map(song => `
      <div class="song-item" data-category="${escapeHtml(song.category)}">
        <div class="song-info">
          <span class="song-title">${escapeHtml(song.title)}</span>
          <span class="song-artist">${escapeHtml(song.artist)}</span>
        </div>
        <span class="song-badge">${escapeHtml(song.badge)}</span>
      </div>
    `)
    .join('');
}

async function loadSongs() {
  const container = document.getElementById('songs-container');
  if (!container) return;

  try {
    const res = await fetch(SONGS_CSV_URL + '&v=' + Date.now());
    if (!res.ok) throw new Error('HTTP status ' + res.status);
    const csvText = await res.text();

    const rows = parseSongsCSV(csvText);
    if (rows.length < 2) return;

    // Detect column positions dynamically from Row 1 headers
    const headers = rows[0].map(h => h.trim().toLowerCase());
    const titleIdx = headers.findIndex(h => h === 'title' || h === 'song' || h === 'name');
    const artistIdx = headers.findIndex(h => h === 'artist');
    const catIdx = headers.findIndex(h => h === 'category' || h === 'genre');
    const badgeIdx = headers.findIndex(h => h === 'badge');

    const tCol = titleIdx !== -1 ? titleIdx : 0;
    const aCol = artistIdx !== -1 ? artistIdx : 1;
    const cCol = catIdx !== -1 ? catIdx : 2;

    allSongs = rows
      .slice(1)
      .map(cols => {
        const title = (cols[tCol] || '').trim();
        const artist = (cols[aCol] || '').trim();
        const category = (cols[cCol] || 'Dance, Funk & R&B').trim();
        const badge = badgeIdx !== -1 && (cols[badgeIdx] || '').trim()
          ? cols[badgeIdx].trim()
          : getBadgeLabel(category);
        return { title, artist, category, badge };
      })
      .filter(song => song.title)
      .sort((a, b) => a.title.localeCompare(b.title));

    renderSongs();
  } catch (err) {
    console.error('Error loading song list:', err);
    // Keep any existing static fallback items if fetch fails
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('song-search');
  const filterButtons = document.querySelectorAll('.filter-btn');

  if (searchInput) {
    searchInput.addEventListener('input', e => {
      searchQuery = e.target.value;
      renderSongs();
    });
  }

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.filter || 'all';
      renderSongs();
    });
  });

  loadSongs();
});
