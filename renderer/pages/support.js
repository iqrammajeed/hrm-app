window.AppPages = window.AppPages || {};

window.AppPages.support = function () {
  $('#main-content').html(`
    <div class="panel">
      <h2 style="margin-top:0;">Help & Support</h2>
      <form id="ticket-form" style="max-width:420px; margin-bottom:20px;">
        <label for="ticket-subject">Subject</label>
        <input type="text" id="ticket-subject" required placeholder="Issue summary" />
        <label for="ticket-desc">Description</label>
        <input type="text" id="ticket-desc" required placeholder="Describe the issue" />
        <button type="submit">Raise Ticket</button>
      </form>
      <p id="ticket-msg" style="font-size:13px; color:#475569;"></p>
      <div id="ticket-list" style="font-size:13px; color:#475569;">Loading tickets...</div>
    </div>
  `);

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
};
