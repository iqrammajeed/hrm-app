window.AppPages = window.AppPages || {};

window.AppPages.docs = function () {
  $('#main-content').html(`
    <div class="panel">
      <h2 style="margin-top:0;">Company Docs</h2>
      <div id="docs-list" style="font-size:13px; color:#475569;">Loading documents...</div>
    </div>
  `);

  window.AppAPI.request('/docs', 'GET')
    .then((res) => {
      const list = Array.isArray(res) ? res : res?.docs || [];
      if (list.length === 0) return $('#docs-list').text('No documents available.');
      const items = list
        .map(
          (d) =>
            `<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;"><strong>${d.title || 'Document'}</strong> — ${d.description || ''}</li>`
        )
        .join('');
      $('#docs-list').html(`<ul style="list-style:none; padding:0; margin:0;">${items}</ul>`);
    })
    .catch(() => $('#docs-list').text('Failed to load documents.'));
};
