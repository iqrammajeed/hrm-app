$(function () {
  if (!window.AppLayout.init('daily-arrival')) return;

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
      .then(() => $('#arrival-msg').text('Bio break started.'))
      .catch(() => $('#arrival-msg').text('Failed to start break.'));
  });

  $('#btn-end-break').on('click', () => {
    window.AppAPI.request('/session/end-break', 'POST')
      .then(() => $('#arrival-msg').text('Break ended.'))
      .catch(() => $('#arrival-msg').text('Failed to end break.'));
  });
});
