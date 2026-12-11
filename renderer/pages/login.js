$(function () {
  if (localStorage.getItem('voctrum_user')) {
    window.location.href = './dashboard.html';
    return;
  }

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
      localStorage.setItem(
        'voctrum_user',
        JSON.stringify(res?.user || { email, policy: ['sessionAccess'] })
      );
      window.location.href = './dashboard.html';
    } catch (err) {
      $('#login-error').text(err?.responseJSON?.message || 'Login failed');
    }
  });
});
