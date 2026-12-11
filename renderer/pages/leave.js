window.AppPages = window.AppPages || {};

window.AppPages.leave = function () {
  $('#main-content').html(`
    <div class="panel">
      <h2 style="margin-top:0;">Leave Management</h2>
      <form id="leave-form" style="max-width:420px; margin-bottom:20px;">
        <label for="leave-type">Leave Type</label>
        <input type="text" id="leave-type" required placeholder="Sick / Casual / Annual" />
        <label for="leave-reason">Reason</label>
        <input type="text" id="leave-reason" required placeholder="Brief reason" />
        <button type="submit">Apply Leave</button>
      </form>
      <p id="leave-msg" style="font-size:13px; color:#475569;"></p>
      <div id="leave-list" style="font-size:13px; color:#475569;">Loading leave records...</div>
    </div>
  `);

  const load = () => {
    window.AppAPI.request('/leave', 'GET')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.leaves || [];
        if (list.length === 0) return $('#leave-list').text('No leave applications found.');
        const items = list
          .map(
            (l) =>
              `<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;"><strong>${l.type || 'Leave'}</strong> — ${l.status || 'Pending'} (${l.reason || ''})</li>`
          )
          .join('');
        $('#leave-list').html(`<ul style="list-style:none; padding:0; margin:0;">${items}</ul>`);
      })
      .catch(() => $('#leave-list').text('Failed to load leave records.'));
  };

  $('#leave-form').on('submit', (e) => {
    e.preventDefault();
    window.AppAPI.request('/leave', 'POST', {
      type: $('#leave-type').val(),
      reason: $('#leave-reason').val(),
    })
      .then(() => {
        $('#leave-msg').text('Leave applied successfully.');
        $('#leave-form')[0].reset();
        load();
      })
      .catch(() => $('#leave-msg').text('Failed to apply leave.'));
  });

  load();
};
