window.AppPages = window.AppPages || {};

window.AppPages['daily-arrival'] = function () {
  $('#main-content').html(`
    <div class="panel">
      <h2 style="margin-top:0;">Daily Arrival</h2>
      <p style="color:#64748b;">Manage your shift clock-in, clock-out, and breaks.</p>
      <div style="display:flex; gap:10px; margin-top:16px; flex-wrap:wrap;">
        <button id="btn-clock-in">Clock In</button>
        <button id="btn-clock-out" class="danger">Clock Out</button>
        <button id="btn-start-break" class="secondary">Start Bio Break</button>
        <button id="btn-end-break" class="secondary">End Break</button>
      </div>
      <p id="arrival-msg" style="margin-top:14px; font-size:13px; color:#475569;"></p>
    </div>
  `);

  $('#btn-clock-in').on('click', () => {
    window.AppAPI.request('/session/login', 'POST')
      .then(() => $('#arrival-msg').text('Clocked in successfully.'))
      .catch(() => $('#arrival-msg').text('Failed to clock in.'));
  });

  $('#btn-clock-out').on('click', () => {
    window.AppAPI.request('/session/logout', 'POST')
      .then(() => $('#arrival-msg').text('Clocked out successfully.'))
      .catch(() => $('#arrival-msg').text('Failed to clock out.'));
  });

  $('#btn-start-break').on('click', () => {
    window.AppAPI.request('/session/start-break', 'POST', { trigger: 'manual' })
      .then(() => {
        $('#session-badge').text('On Bio Break').css({ background: '#fef3c7', color: '#92400e' });
        $('#arrival-msg').text('Bio break started.');
      })
      .catch(() => $('#arrival-msg').text('Failed to start break.'));
  });

  $('#btn-end-break').on('click', () => {
    window.AppAPI.request('/session/end-break', 'POST')
      .then(() => {
        $('#session-badge').text('Active').css({ background: '#dcfce7', color: '#166534' });
        $('#arrival-msg').text('Break ended.');
      })
      .catch(() => $('#arrival-msg').text('Failed to end break.'));
  });
};
