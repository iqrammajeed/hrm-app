$(function () {
  if (!window.AppLayout.init('employees')) return;

  const load = () => {
    window.AppAPI.request('/employees', 'GET')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.employees || [];
        if (list.length === 0) return $('#employees-list').text('No employees found.');
        const rows = list
          .map(
            (e) =>
              `<tr>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${e.fName || ''} ${e.lName || ''}</td>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${e.email || ''}</td>
                <td style="padding:8px; border-bottom:1px solid #e2e8f0;">${e.role || e.designation || '-'}</td>
              </tr>`
          )
          .join('');
        $('#employees-list').html(`
          <table style="width:100%; border-collapse:collapse; text-align:left;">
            <thead><tr style="background:#f1f5f9;"><th style="padding:8px;">Name</th><th style="padding:8px;">Email</th><th style="padding:8px;">Role</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        `);
      })
      .catch(() => $('#employees-list').text('Failed to load employees.'));
  };

  $('#btn-refresh-employees').on('click', load);
  load();
});
