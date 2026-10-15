'use strict';
// Renders the top navigation bar on every protected page

function renderNav(activePage) {
  const user = api.getUser();
  if (!user) return;

  const initials = user.username.slice(0, 2).toUpperCase();
  const links = [
    { href: '/journey.html',      label: 'Journey',      id: 'journey' },
    { href: '/practice.html',     label: 'Practice',     id: 'practice' },
    { href: '/achievements.html', label: 'Achievements', id: 'achievements' },
    { href: '/leaderboard.html',  label: 'Leaderboard',  id: 'leaderboard' },
  ];

  const nav = document.createElement('nav');
  nav.className = 'top-nav';
  nav.innerHTML = `
    <div class="nav-brand"><a href="/dashboard.html">🎨 ColorMath</a></div>
    <div class="nav-links">
      ${links.map(l => `
        <a href="${l.href}" class="${activePage === l.id ? 'active' : ''}">${l.label}</a>
      `).join('')}
    </div>
    <div class="nav-user">
      <a href="/profile.html" class="user-chip ${activePage === 'profile' ? 'active' : ''}">
        ${typeof Avatar !== 'undefined'
          ? Avatar.canvasHtml(Avatar.fromUser(user), { className: 'sm', scale: 2 })
          : `<div class="avatar" style="background:${user.avatarColor || '#58a6ff'}">${initials}</div>`}
        <span>${user.username}</span>
      </a>
      <button class="logout-btn" id="logoutBtn">Logout</button>
    </div>
  `;

  document.body.prepend(nav);
  if (typeof Avatar !== 'undefined') Avatar.hydrate(nav);

  document.getElementById('logoutBtn').addEventListener('click', () => {
    api.clearAuth();
    window.location.href = '/login.html';
  });
}

// Helper — format a UTC datetime string to a readable local date
function fmtDate(dt) {
  if (!dt) return '—';
  return new Date(dt + (dt.includes('Z') ? '' : 'Z')).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

// Stars string helper
function starsHtml(n) {
  const full  = Math.round(n || 0);
  const empty = 3 - full;
  return '<span class="stars-display">' + '⭐'.repeat(full) + '☆'.repeat(empty) + '</span>';
}
