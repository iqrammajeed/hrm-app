$(function () {
  const user = window.AppLayout.init('dashboard');
  if (!user) return;

  $('#dash-user').text(user?.fName || user?.email || '');

  const updateClock = () => $('#dash-clock').text(new Date().toLocaleTimeString());
  updateClock();
  setInterval(updateClock, 1000);

  setInterval(async () => {
    if (window.electron) {
      const idle = await window.electron.getIdleTime();
      $('#idle-readout').text(idle);
    }
  }, 2000);

  const renderTasks = (tasks) => {
    if (!tasks || tasks.length === 0) {
      $('#dash-tasks').html('<li style="color:#94a3b8;">No tasks logged yet.</li>');
      return;
    }
    $('#dash-tasks').html(
      tasks
        .map((t) => `<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;">${t.title || t.task || t}</li>`)
        .join('')
    );
  };

  window.AppAPI.request('/session/get-session', 'GET')
    .then((res) => {
      renderTasks(res?.tasks || []);
      if (res?.breakType) $('#dash-break-status').text(res.breakType).css('color', '#92400e');
      if (res?.totalWorkingTime) $('#dash-working-time').text(res.totalWorkingTime);
      if (Array.isArray(res?.birthdays) && res.birthdays.length > 0) {
        $('#dash-birthdays').html(res.birthdays.map((b) => `<div>${b.name || b.email}</div>`).join(''));
      }
    })
    .catch(() => renderTasks([]));

  $('#task-form').on('submit', (e) => {
    e.preventDefault();
    const title = $('#task-input').val();
    if (!title) return;
    $('#dash-tasks').append(`<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;">${title}</li>`);
    $('#task-input').val('');
  });
});
