$(function () {
  if (!window.AppLayout.init('support')) return;

  const load = () => {
    window.AppAPI.request('/support/ticket', 'GET')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.tickets || [];
        if (list.length === 0) return $('#ticket-list').text('No support tickets found.');
        const items = list
          .map(
            (t) =>
              `<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;"><strong>${t.subject || 'Ticket'}</strong> — ${t.status || 'Open'}</li>`
          )
          .join('');
        $('#ticket-list').html(`<ul style="list-style:none; padding:0; margin:0;">${items}</ul>`);
      })
      .catch(() => $('#ticket-list').text('Failed to load tickets.'));
  };

  $('#ticket-form').on('submit', (e) => {
    e.preventDefault();
    window.AppAPI.request('/support/ticket', 'POST', {
      subject: $('#ticket-subject').val(),
      description: $('#ticket-desc').val(),
    })
      .then(() => {
        $('#ticket-msg').text('Ticket submitted successfully.');
        $('#ticket-form')[0].reset();
        load();
      })
      .catch(() => $('#ticket-msg').text('Failed to submit ticket.'));
  });

  load();
});
