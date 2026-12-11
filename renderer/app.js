const PING_INTERVAL_MS = 3 * 60 * 1000;
const IDLE_THRESHOLD_SEC = 180;
const WARNING_COUNTDOWN_SEC = 15;

const NAV_ITEMS = [
  { route: 'dashboard', label: 'Dashboard', criteria: ['sessionAccess'] },
  { route: 'attendance', label: 'Attendance', criteria: ['sessionAccess'] },
  { route: 'daily-arrival', label: 'Daily Arrival', criteria: ['sessionAccess'] },
  { route: 'leave', label: 'Leave', criteria: ['sessionAccess'] },
  { route: 'performance', label: 'Performance', criteria: ['sessionAccess'] },
  { route: 'employees', label: 'Employees', criteria: ['fullAccess', 'view-all-employees'] },
  { route: 'docs', label: 'Company Docs', criteria: [] },
  { route: 'support', label: 'Support', criteria: [] },
];

let currentUser = null;
let pingTimer = null;
let idleTimer = null;
let warningTimer = null;
let warningRemaining = WARNING_COUNTDOWN_SEC;

function renderNav() {
  const policy = Array.isArray(currentUser?.policy) ? currentUser.policy : [];
  const $nav = $('#main-nav').empty();

  NAV_ITEMS.forEach((item) => {
    const allowed =
      item.criteria.length === 0 || item.criteria.some((role) => policy.includes(role));
    if (allowed) {
      $nav.append(`<a href="#/${item.route}" data-route="${item.route}">${item.label}</a>`);
    }
  });
}

function renderRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '') || 'dashboard';
  $('#main-nav a').removeClass('active');
  $(`#main-nav a[data-route="${hash}"]`).addClass('active');

  const pageFn = window.AppPages?.[hash] || window.AppPages?.dashboard;
  if (typeof pageFn === 'function') {
    pageFn(currentUser);
  }
}

function startSessionTracking() {
  stopSessionTracking();

  const hasSessionAccess = currentUser?.policy?.includes('sessionAccess');
  const userId = currentUser?.id || currentUser?._id;
  const email = currentUser?.email;

  if (hasSessionAccess && userId && email) {
    const sendPing = () => {
      window.AppAPI.request('/Session-Ping', 'POST', { id: userId, email }).catch((err) => {
        console.error('Session ping failed:', err);
      });
    };
    sendPing();
    pingTimer = setInterval(sendPing, PING_INTERVAL_MS);
  }

  idleTimer = setInterval(async () => {
    if (!window.electron) return;
    const idleSec = await window.electron.getIdleTime();
    $('#idle-readout').text(idleSec);

    if (idleSec >= IDLE_THRESHOLD_SEC && !warningTimer) {
      warningRemaining = WARNING_COUNTDOWN_SEC;
      $('#idle-countdown').text(warningRemaining);
      $('#idle-warning').removeClass('hidden');

      warningTimer = setInterval(() => {
        warningRemaining -= 1;
        $('#idle-countdown').text(warningRemaining);
        if (warningRemaining <= 0) {
          clearInterval(warningTimer);
          warningTimer = null;
          $('#idle-warning').addClass('hidden');
          window.AppAPI.request('/session/start-break', 'POST', { trigger: 'systemInactivity' }).catch(() => {});
          $('#session-badge').text('On Bio Break').css({ background: '#fef3c7', color: '#92400e' });
        }
      }, 1000);
    }
  }, 2000);
}

function stopSessionTracking() {
  if (pingTimer) clearInterval(pingTimer);
  if (idleTimer) clearInterval(idleTimer);
  if (warningTimer) clearInterval(warningTimer);
  pingTimer = null;
  idleTimer = null;
  warningTimer = null;
  $('#idle-warning').addClass('hidden');
}

function showApp(user) {
  currentUser = user;
  $('#login-view').addClass('hidden');
  $('#app-shell').removeClass('hidden');
  $('#user-name').text(
    user?.fName && user?.lName ? `${user.fName} ${user.lName}` : user?.email || 'Employee'
  );
  renderNav();
  renderRoute();
  startSessionTracking();
}

function showLogin() {
  stopSessionTracking();
  currentUser = null;
  $('#app-shell').addClass('hidden');
  $('#login-view').removeClass('hidden');
  $('#login-error').text('');
}

$(function () {
  $(window).on('hashchange', () => {
    if (currentUser) renderRoute();
  });

  $('#cancel-idle-btn').on('click', () => {
    if (warningTimer) {
      clearInterval(warningTimer);
      warningTimer = null;
    }
    $('#idle-warning').addClass('hidden');
  });

  $('#login-form').on('submit', async function (e) {
    e.preventDefault();
    const email = $('#email').val();
    const password = $('#password').val();

    try {
      const res = await window.AppAPI.request('/Unified-Login', 'POST', {
        form: { email, pwd: password, role: 'employee' },
      });
      if (res?.token && window.electron) {
        await window.electron.saveToken(res.token);
      }
      showApp(res?.user || { email, policy: ['sessionAccess'] });
    } catch (err) {
      $('#login-error').text(err?.responseJSON?.message || 'Login failed');
    }
  });

  $('#logout-btn').on('click', async function () {
    await window.AppAPI.request('/Account-Logout', 'POST').catch(() => {});
    if (window.electron) {
      await window.electron.clearToken();
    }
    showLogin();
  });
});
