window.AppPages = window.AppPages || {};

window.AppPages.attendance = function () {
  $('#main-content').html(`
    <div class="panel">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <h2 style="margin:0;">Attendance</h2>
        <button id="btn-refresh-attendance" class="secondary">Refresh</button>
      </div>
      <div id="attendance-list" style="font-size:13px; color:#475569;">Loading attendance...</div>
    </div>
  `);

  const load = () => {
    window.AppAPI.request('/attendance', 'GET')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.attendance || [];
        if (list.length === 0) return $('#attendance-list').text('No attendance records found.');
        const rows = list
          .map(
            (a) =>
              `<tr>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${a.date || '-'}</td>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${a.status || '-'}</td>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${a.login || '-'}</td>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${a.logout || '-'}</td>
              </tr>`
          )
          .join('');
        $('#attendance-list').html(`
          <table style="width:100%; border-collapse:collapse; text-align:left;">
            <thead><tr style="background:#f1f5f9;"><th style="padding:8px;">Date</th><th style="padding:8px;">Status</th><th style="padding:8px;">Login</th><th style="padding:8px;">Logout</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        `);
      })
      .catch(() => $('#attendance-list').text('Failed to load attendance.'));
  };

  $('#btn-refresh-attendance').on('click', load);
  load();
};
