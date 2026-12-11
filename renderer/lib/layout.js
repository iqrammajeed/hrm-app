window.AppLayout = {
  init(activePage) {
    const raw = localStorage.getItem('voctrum_user');
    if (!raw) {
      window.location.href = './index.html';
      return null;
    }

    const user = JSON.parse(raw);
    const policy = Array.isArray(user?.policy) ? user.policy : [];

    const navItems = [
      { href: './dashboard.html', key: 'dashboard', label: 'Dashboard', criteria: ['sessionAccess'] },
      { href: './attendance.html', key: 'attendance', label: 'Attendance', criteria: ['sessionAccess'] },
      { href: './daily-arrival.html', key: 'daily-arrival', label: 'Daily Arrival', criteria: ['sessionAccess'] },
      { href: './leave.html', key: 'leave', label: 'Leave', criteria: ['sessionAccess'] },
      { href: './performance.html', key: 'performance', label: 'Performance', criteria: ['sessionAccess'] },
      { href: './employees.html', key: 'employees', label: 'Employees', criteria: ['fullAccess', 'view-all-employees'] },
      { href: './docs.html', key: 'docs', label: 'Company Docs', criteria: [] },
      { href: './support.html', key: 'support', label: 'Support', criteria: [] },
    ];

    const links = navItems
      .filter((item) => item.criteria.length === 0 || item.criteria.some((r) => policy.includes(r)))
      .map(
        (item) =>
          `<a href="${item.href}" class="${item.key === activePage ? 'active' : ''}">${item.label}</a>`
      )
      .join('');

    const displayName = user?.fName && user?.lName ? `${user.fName} ${user.lName}` : user?.email || 'Employee';

    $('#app-navbar').html(`
      <div class="brand">
        <div class="brand-badge">VT</div>
        <span>Voctrum WorkHub</span>
      </div>
      <nav>${links}</nav>
      <div class="user-actions">
        <span>${displayName}</span>
        <button id="logout-btn" class="danger" style="padding: 6px 10px; font-size: 12px;">Logout</button>
      </div>
    `);

    $('#logout-btn').on('click', async () => {
      await window.AppAPI.request('/Account-Logout', 'POST').catch(() => {});
      if (window.electron) await window.electron.clearToken();
      localStorage.removeItem('voctrum_user');
      window.location.href = './index.html';
    });

    return user;
  },
};
