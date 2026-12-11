window.AppPages = window.AppPages || {};

window.AppPages.dashboard = function (user) {
  $('#main-content').html(`
    <div style="display:grid; grid-template-columns: repeat(12, 1fr); gap:20px;">
      <!-- Left Column (8 cols): Holidays, Birthdays, TimeSheet -->
      <div style="grid-column: span 8; display:flex; flex-direction:column; gap:20px;">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
          <div class="panel">
            <h3 style="margin-top:0; font-size:15px;">Holiday Calendar</h3>
            <div id="dash-holidays" style="font-size:13px; color:#64748b;">No upcoming holidays</div>
          </div>
          <div class="panel">
            <h3 style="margin-top:0; font-size:15px;">Birthdays</h3>
            <div id="dash-birthdays" style="font-size:13px; color:#64748b;">No birthdays today</div>
          </div>
        </div>

        <div class="panel">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="margin:0; font-size:16px;">TimeSheet &amp; Tasks</h3>
          </div>
          <form id="task-form" style="display:flex; gap:8px; margin-bottom:14px;">
            <input type="text" id="task-input" placeholder="Add a task..." required style="margin-bottom:0; flex:1;" />
            <button type="submit">Add Task</button>
          </form>
          <ul id="dash-tasks" style="list-style:none; padding:0; margin:0; font-size:13px; color:#334155;"></ul>
        </div>
      </div>

      <!-- Right Column (4 cols): TimeClock & BreakStatus -->
      <div style="grid-column: span 4; display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <h3 style="margin-top:0; font-size:15px;">Time Tracking &amp; Clock</h3>
          <div id="dash-clock" style="font-size:26px; font-weight:700; color:#4f46e5; margin:8px 0;">--:--:--</div>
          <div style="font-size:13px; color:#64748b; margin-bottom:12px;">
            Welcome, <strong>${user?.fName || user?.email || ''}</strong>
          </div>
          <div style="font-size:13px; color:#334155;">
            System Idle: <strong id="idle-readout">0</strong>s
          </div>
        </div>

        <div class="panel">
          <h3 style="margin-top:0; font-size:15px;">Break Status</h3>
          <div style="font-size:13px; color:#64748b;">
            Current Status: <strong id="dash-break-status" style="color:#166534;">Active</strong>
          </div>
          <div style="font-size:13px; color:#64748b; margin-top:8px;">
            Total Working Time: <strong id="dash-working-time">0h 0m</strong>
          </div>
        </div>
      </div>
    </div>
  `);

  const updateClock = () => {
    const now = new Date();
    $('#dash-clock').text(now.toLocaleTimeString());
  };
  updateClock();
  const clockInterval = setInterval(() => {
    if (!$('#dash-clock').length) return clearInterval(clockInterval);
    updateClock();
  }, 1000);

  const renderTasks = (tasks) => {
    if (!tasks || tasks.length === 0) {
      $('#dash-tasks').html('<li style="color:#94a3b8;">No tasks logged yet.</li>');
      return;
    }
    const items = tasks
      .map((t) => `<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;">${t.title || t.task || t}</li>`)
      .join('');
    $('#dash-tasks').html(items);
  };

  window.AppAPI.request('/session/get-session', 'GET')
    .then((res) => {
      renderTasks(res?.tasks || []);
      if (res?.breakType) {
        $('#dash-break-status').text(res.breakType).css('color', '#92400e');
      }
      if (res?.totalWorkingTime) {
        $('#dash-working-time').text(res.totalWorkingTime);
      }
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
};
