$(function () {
  if (!window.AppLayout.init('performance')) return;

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
});
