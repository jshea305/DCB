// DownCity Band - Upcoming Shows
const SHOWS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSdaOcRoj764JGxFgSfy_HPGJv2zDyS-kKnhguG2eu97RYYfs_Wpb6sXTPocshnfgWz3cFoYZhoZQQI/pub?gid=313956637&single=true&output=csv';

function parseShowsCSV(text) {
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

async function loadShows() {
  const container = document.getElementById('shows-container');
  if (!container) return;

  try {
    const res = await fetch(SHOWS_CSV_URL + '&v=' + Date.now());
    if (!res.ok) throw new Error('HTTP status ' + res.status);
    const csvText = await res.text();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rows = parseShowsCSV(csvText).slice(1); // Skip Row 1 header
    const shows = rows
      .map(cols => ({
        name: (cols[0] || '').trim(),
        date: (cols[1] || '').trim(),
        mapLink: (cols[2] || '').trim(),
        isoDate: (cols[3] || '').trim()
      }))
      .filter(show => {
        if (!show.name) return false;
        if (show.isoDate) {
          const showDate = new Date(show.isoDate + 'T00:00:00');
          if (!isNaN(showDate) && showDate < today) return false;
        }
        return true;
      });

    if (shows.length === 0) {
      container.innerHTML = '<div class="show-item"><div class="show-name">No upcoming public shows currently scheduled.</div></div>';
      return;
    }

    container.innerHTML = shows.map(show => {
      const nameHtml = show.mapLink
        ? `<a href="${show.mapLink}" target="_blank" rel="noopener">${show.name}</a>`
        : show.name;

      return `
        <div class="show-item">
          <div class="show-details">
            <div class="show-name">${nameHtml}</div>
          </div>
          <div class="show-date">${show.date}</div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading shows:', err);
    container.innerHTML = '<div class="show-item"><div class="show-name" style="color: #f87171;">Unable to load upcoming shows list.</div></div>';
  }
}

document.addEventListener('DOMContentLoaded', loadShows);
