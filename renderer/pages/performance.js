window.AppPages = window.AppPages || {};

window.AppPages.performance = function () {
  $('#main-content').html(`
    <div class="panel">
      <h2 style="margin-top:0;">Performance</h2>
      <div id="performance-list" style="font-size:13px; color:#475569;">Loading KPIs...</div>
    </div>
  `);

  window.AppAPI.request('/performance', 'GET')
    .then((res) => {
      const list = Array.isArray(res) ? res : res?.metrics || [];
      if (list.length === 0) return $('#performance-list').text('No performance metrics available.');
      const items = list
        .map(
          (m) =>
            `<li style="padding:6px 0; border-bottom:1px solid #e2e8f0;"><strong>${m.title || m.metric || 'KPI'}</strong>: ${m.score ?? m.value ?? '-'}</li>`
        )
        .join('');
      $('#performance-list').html(`<ul style="list-style:none; padding:0; margin:0;">${items}</ul>`);
    })
    .catch(() => $('#performance-list').text('Failed to load performance metrics.'));
};
