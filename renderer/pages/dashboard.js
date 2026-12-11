window.AppPages = window.AppPages || {};

window.AppPages.dashboard = function (user) {
  const userName = user?.fName || user?.email || 'User';
  const apiBase = 'https://api.voctrum.com/api';

  // ============================================
  // HOLIDAY CALENDAR DATA (2026) - Matching React version exactly
  // ============================================
  const HOLIDAYS_2026 = [
    { date: "2026-01-01", name: "New Year's Day", type: "Public" },
    { date: "2026-01-26", name: "Australia Day", type: "Public" },
    { date: "2026-03-09", name: "Labour Day", type: "Public" },
    { date: "2026-04-03", name: "Good Friday", type: "Public" },
    { date: "2026-04-04", name: "Flex Day", type: "Company Flex" },
    { date: "2026-04-06", name: "Easter Monday", type: "Public" },
    { date: "2026-04-25", name: "ANZAC Day", type: "Public" },
    { date: "2026-06-08", name: "King's Birthday", type: "Public" },
    { date: "2026-09-25", name: "Friday before AFL Grand Final", type: "Public" },
    { date: "2026-11-03", name: "Melbourne Cup", type: "Public" },
    { date: "2026-12-25", name: "Christmas Day", type: "Public" },
    { date: "2026-12-26", name: "Flex Day", type: "Company Flex" },
    { date: "2026-12-28", name: "Boxing Day", type: "Public" },
  ];

  const getQuarter = (dateStr) => {
    const month = parseInt(dateStr.split('-')[1], 10);
    if (month <= 3) return 'Q1';
    if (month <= 6) return 'Q2';
    if (month <= 9) return 'Q3';
    return 'Q4';
  };

  const holidaysByQuarter = HOLIDAYS_2026.reduce((acc, h) => {
    const q = getQuarter(h.date);
    if (!acc[q]) acc[q] = [];
    acc[q].push(h);
    return acc;
  }, {});

  // ============================================
  // TIME SHEET SLOTS - Matching React version exactly
  // ============================================
  const TIME_SLOTS = [
    { start: 5 * 60 + 30, end: 6 * 60 + 30 },
    { start: 6 * 60 + 30, end: 7 * 60 },
    { start: 8 * 60, end: 9 * 60 },
    { start: 9 * 60, end: 10 * 60 },
    { start: 10 * 60, end: 11 * 60 },
    { start: 11 * 60, end: 12 * 60 },
    { start: 13 * 60, end: 14 * 60 },
  ];

  const formatSlotTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const period = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;
    const displayMinutes = mins.toString().padStart(2, "0");
    return `${displayHours}:${displayMinutes} ${period}`;
  };

  // ============================================
  // STATE MANAGEMENT
  // ============================================
  const state = {
    tasks: [],
    birthdays: [],
    breakType: null,
    breakTimes: { breakOne: { start: null, end: null }, breakTwo: { start: null, end: null }, bioBreaks: [] },
    totalWorkingTime: '00:00:00',
    logTimings: { login: null, logout: null },
    logger: null,
    inMeeting: false,
    meetingTimes: [],
    isLoading: true,
    isBirthdaysLoading: true,
    isSessionLoading: true,
    // TimeSheet editing state
    editingRow: null,
    draftTask: '',
    savingRow: null,
    // Modal states
    breakModalOpen: false,
    sessionModalOpen: false,
    breakActionModalOpen: false,
    breakActionType: null, // 'bio' | 'regular' | 'breakOne' | 'breakTwo'
    holidayModalOpen: false,
    holidayModalQuarter: 'Q1',
    birthdayModalOpen: false,
    currentMonthName: '',
  };

  // ============================================
  // API HELPERS
  // ============================================
  const apiRequest = async (endpoint, method = 'GET', data = null) => {
    const options = {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    };
    if (data) options.body = JSON.stringify(data);
    const res = await fetch(`${apiBase}${endpoint}`, options);
    return res.json();
  };

  // Toast notification system matching sonner
  const toast = (message, type = 'info') => {
    const colors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6' };
    const icons = {
      success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    const $toast = $(`
      <div class="toast-item" style="
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: white;
        color: #1e293b;
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05);
        z-index: 10000;
        animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        max-width: 380px;
        min-width: 280px;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        border-left: 4px solid ${colors[type]};
      ">
        <div style="flex-shrink: 0; color: ${colors[type]}; margin-top: 2px;">${icons[type]}</div>
        <div style="flex: 1; font-size: 14px; line-height: 1.5;">${message}</div>
        <button class="toast-close" style="
          background: none; border: none; color: #94a3b8; cursor: pointer;
          padding: 4px; border-radius: 6px; display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
        " onmouseover="this.style.background='#f1f5f9'; this.style.color='#1e293b'" onmouseout="this.style.background='none'; this.style.color='#94a3b8'">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    `);

    // Stack toasts vertically
    const $existingToasts = $('.toast-item');
    let bottomOffset = 24;
    $existingToasts.each(function() {
      bottomOffset += $(this).outerHeight() + 12;
    });
    $toast.css('bottom', bottomOffset + 'px');

    $('body').append($toast);

    const removeToast = () => {
      $toast.css('animation', 'slideOut 0.2s cubic-bezier(0.16, 1, 0.3, 1)');
      setTimeout(() => {
        $toast.remove();
        // Reposition remaining toasts
        $('.toast-item').each(function(i) {
          let newBottom = 24;
          for (let j = 0; j < i; j++) {
            newBottom += $($('.toast-item')[j]).outerHeight() + 12;
          }
          $(this).animate({ bottom: newBottom + 'px' }, 200);
        });
      }, 200);
    };

    $toast.find('.toast-close').on('click', removeToast);
    setTimeout(removeToast, 4000);
  };

  // Add toast animations and global styles
  if (!$('#dashboard-global-styles').length) {
    $('head').append(`
      <style id="dashboard-global-styles">
        @keyframes slideIn { from { opacity: 0; transform: translateX(100px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes slideOut { from { opacity: 1; transform: translateX(0); } to { opacity: 0; transform: translateX(100px); } }
        @keyframes modalIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); } 50% { box-shadow: 0 0 0 10px rgba(245, 158, 11, 0); } }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @keyframes denseGlowIndigo {
          0%, 100% { box-shadow: 0 0 30px 5px rgba(99, 102, 241, 0.25), 0 0 60px 10px rgba(99, 102, 241, 0.15); }
          50% { box-shadow: 0 0 50px 15px rgba(99, 102, 241, 0.4), 0 0 100px 20px rgba(99, 102, 241, 0.25); }
        }
        @keyframes denseGlowRose {
          0%, 100% { box-shadow: 0 0 30px 5px rgba(244, 63, 94, 0.25), 0 0 60px 10px rgba(244, 63, 94, 0.15); }
          50% { box-shadow: 0 0 50px 15px rgba(244, 63, 94, 0.4), 0 0 100px 20px rgba(244, 63, 94, 0.25); }
        }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        .skeleton {
          background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: 12px;
        }

        /* Custom scrollbar */
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

        /* Focus styles */
        .focus-ring:focus { outline: none; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2); }
        .focus-ring-error:focus { outline: none; box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2); }
      </style>
    `);
  }

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================
  const getCurrentISTDate = () => {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    return new Date(now.getTime() + istOffset);
  };

  // ============================================
  // RENDER FUNCTIONS
  // ============================================

  // --- HOLIDAY CALENDAR ---
  const renderHolidayCalendar = () => {
    const now = getCurrentISTDate();

    // Find next upcoming holiday
    let nextHoliday = null;
    for (const h of HOLIDAYS_2026) {
      const holidayDate = new Date(h.date);
      if (holidayDate >= now) {
        nextHoliday = h;
        break;
      }
    }

    const currentMonthName = now.toLocaleString('en-US', { month: 'long' });
    state.currentMonthName = currentMonthName;

    const html = `
      <div class="panel holiday-calendar" style="
        background: white;
        border-radius: 12px;
        padding: 20px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06);
        border: 1px solid #e2e8f0;
        height: 100%;
        display: flex;
        flex-direction: column;
        min-height: 200px;
      ">
        <div class="p-5 flex flex-col justify-between h-full space-y-4" style="flex: 1; display: flex; flex-direction: column; justify-content: space-between;">
          <div class="flex items-start justify-between">
            <div class="space-y-1">
              <div class="flex items-center space-x-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 tracking-wider uppercase">
                <svg class="w-3.5 h-3.5 text-amber-500 animate-pulse" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                <span>Next Scheduled Break</span>
              </div>
              ${nextHoliday ? `
                <h4 class="text-xl font-bold tracking-tight text-slate-900 mt-1">${nextHoliday.name}</h4>
              ` : `
                <p class="text-sm font-medium text-slate-500">No corporate breaks left this year.</p>
              `}
            </div>
            <div class="p-2.5 bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 rounded-xl">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
          </div>

          ${nextHoliday ? `
          <div class="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div class="text-xs">
              <span class="font-semibold block text-slate-900 dark:text-slate-100">
                ${new Date(nextHoliday.date).toLocaleDateString('en-US', { weekday: 'long', day: '2-digit', month: 'short' })}
              </span>
              <span class="text-[11px] text-slate-500 dark:text-slate-400">
                Classification: ${nextHoliday.type}
              </span>
            </div>
            <button id="holiday-view-all" class="inline-flex items-center space-x-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-600/5 hover:bg-indigo-600/10 dark:bg-indigo-500/5 dark:hover:bg-indigo-500/10 px-3 py-2 rounded-lg transition-all duration-200 cursor-pointer">
              <span>Full Calendar</span>
              <svg class="w-3.5 h-3.5 transform transition-transform duration-200" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          ` : ''}
        </div>
      </div>
    `;
    $('#holiday-calendar-container').html(html);

    $('#holiday-view-all').on('click', openHolidayModal);
  };

  const openHolidayModal = () => {
    state.holidayModalOpen = true;
    state.holidayModalQuarter = 'Q1';
    renderHolidayModal();
    $('#holiday-modal-overlay').fadeIn(200);
  };

  const closeHolidayModal = () => {
    state.holidayModalOpen = false;
    $('#holiday-modal-overlay').fadeOut(200, () => $('#holiday-modal-overlay').remove());
  };

  const renderHolidayModal = () => {
    const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
    const today = getCurrentISTDate();

    const html = `
      <div id="holiday-modal-overlay" style="
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 1000;
        display: flex; align-items: center; justify-content: center; padding: 24px;
        backdrop-filter: blur(4px); animation: fadeIn 0.3s ease;
      ">
        <div style="
          background: white; border-radius: 16px; max-width: 800px; width: 100%;
          max-height: 90vh; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
          animation: modalIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex; flex-direction: column;
        ">
          <!-- Modal Header -->
          <div style="padding: 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
            <div class="flex items-center space-x-3">
              <div class="p-2 bg-indigo-600 text-white rounded-lg shadow-xs">
                <svg class="w-4 h-4" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </div>
              <div>
                <h3 class="text-lg font-bold tracking-tight text-slate-900">Corporate Registry Workspace</h3>
                <p class="text-xs text-slate-500">Fiscal Leave Blueprint & Company Holiday Mapping Timeline (2026)</p>
              </div>
            </div>
            <button id="close-holiday-modal" style="
              background: none; border: none; font-size: 20px; color: #94a3b8; cursor: pointer;
              width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;
              transition: all 0.2s;
            " onmouseover="this.style.background='#f1f5f9'; this.style.color='#1e293b'" onmouseout="this.style.background='none'; this.style.color='#94a3b8'">×</button>
          </div>

          <div style="flex: 1; overflow-y: auto; padding: 24px; space-y-6">

            <!-- Highlight Legend Ribbon -->
            <div class="flex flex-wrap items-center gap-4 p-3.5 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium">
              <span class="text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Legend Matrix:</span>
              <div class="flex items-center space-x-1.5">
                <span class="w-2.5 h-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-500" />
                <span class="text-slate-900 dark:text-slate-100">Standard Public Holiday</span>
              </div>
              <div class="flex items-center space-x-1.5">
                <span class="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                <span class="text-slate-900 dark:text-slate-100">Company Flex Framework</span>
              </div>
              <div class="flex items-center space-x-1.5 ml-auto">
                <svg class="w-3.5 h-3.5 text-amber-500 fill-amber-500" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                <span class="text-slate-500 dark:text-slate-400">Current Active Month (${state.currentMonthName})</span>
              </div>
            </div>

            <!-- Responsive Quarterly Layout Grid -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              ${quarters.map((quarterName, qIdx) => {
                const quarterHolidays = holidaysByQuarter[quarterName] || [];
                return `
                  <div
                    key="${quarterName}"
                    style="animation-delay: ${qIdx * 75}ms; animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) ${qIdx * 75}ms both;"
                    class="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200"
                  >
                    <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2.5 mb-3">
                      <h4 class="text-sm font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">${quarterName} Micro-Timeline</h4>
                      <span class="text-[11px] font-mono font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md">
                        ${quarterHolidays.length} ${quarterHolidays.length === 1 ? "Event" : "Events"}
                      </span>
                    </div>

                    ${quarterHolidays.length > 0 ? `
                      <div class="space-y-2.5">
                        ${quarterHolidays.map((holiday, hIdx) => {
                          const isFlex = holiday.type === "Company Flex";
                          const holidayDate = new Date(holiday.date);
                          const isCurrentMonth = holidayDate.getMonth() === today.getMonth();
                          return `
                            <div
                              key="${hIdx}"
                              class="flex items-center justify-between p-2.5 rounded-lg border transition-all duration-150 ${
                                isCurrentMonth
                                  ? "bg-indigo-600/3 dark:bg-indigo-500/2 border-indigo-600/30 dark:border-indigo-500/30"
                                  : "bg-transparent border-slate-100 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800/30 hover:border-slate-200 dark:hover:border-slate-700"
                              }"
                            >
                              <div class="flex items-center space-x-2.5 min-w-0">
                                <div class="w-1.5 h-7 rounded-full shrink-0 ${isFlex ? "bg-emerald-500" : "bg-indigo-600 dark:bg-indigo-500"}" />
                                <div class="truncate">
                                  <div class="flex items-center space-x-1">
                                    <span class="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">${holiday.name}</span>
                                    ${isCurrentMonth ? '<svg class="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' : ''}
                                  </div>
                                  <span class="text-[10px] text-slate-500 dark:text-slate-400 font-medium">${holidayDate.toLocaleDateString('en-US', { weekday: 'long' })}</span>
                                </div>
                              </div>
                              <div class="flex items-center space-x-2 shrink-0 pl-2">
                                <span class="text-[11px] font-mono font-medium px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-md border border-slate-200/30 dark:border-slate-700/30">
                                  ${holidayDate.toLocaleDateString('en-US', { day: '2-digit', month: 'short' })}
                                </span>
                                ${isFlex ? `
                                  <div class="p-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-md">
                                    <svg class="w-3.5 h-3.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                                  </div>
                                ` : ''}
                              </div>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    ` : `
                      <div class="text-center py-6 text-slate-500 dark:text-slate-400 text-xs italic">
                        No active breaks scheduled inside this sector.
                      </div>
                    `}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Modal Footer Controls -->
          <div style="padding: 16px 24px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; background: #f8fafc;">
            <button id="close-holiday-modal-footer" style="
              px-4 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer
            ">Dismiss View</button>
          </div>
        </div>
      </div>
    `;
    $('body').append(html);

    $('#close-holiday-modal, #close-holiday-modal-footer').on('click', closeHolidayModal);
    $('#holiday-modal-overlay').on('click', (e) => { if (e.target === e.currentTarget) closeHolidayModal(); });
    // Quarter tabs would need re-rendering on click - simplified for now
  };

  // --- BIRTHDAY WIDGET ---
  const renderBirthdayWidget = (birthdays) => {
    const now = getCurrentISTDate();

    const todayBirthdays = birthdays.filter(b => {
      if (!b.dob) return false;
      const dob = new Date(b.dob);
      const dobMonth = dob.getMonth();
      const dobDay = dob.getDate();
      const todayMonth = now.getMonth();
      const todayDay = now.getDate();
      return dobMonth === todayMonth && dobDay === todayDay;
    });

    const upcomingBirthdays = birthdays.filter(b => {
      if (!b.dob) return false;
      const dob = new Date(b.dob);
      const thisYear = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
      const nextYear = new Date(now.getFullYear() + 1, dob.getMonth(), dob.getDate());
      const target = thisYear >= now ? thisYear : nextYear;
      const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays <= 30;
    }).sort((a, b) => {
      const ad = new Date(now.getFullYear(), new Date(a.dob).getMonth(), new Date(a.dob).getDate());
      const bd = new Date(now.getFullYear(), new Date(b.dob).getMonth(), new Date(b.dob).getDate());
      return ad - bd;
    }).slice(0, 5);

    const html = `
      <div class="panel birthday-widget" style="
        background: white;
        border-radius: 12px;
        padding: 20px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06);
        border: 1px solid #e2e8f0;
        height: 100%;
        display: flex;
        flex-direction: column;
        min-height: 200px;
      ">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0; font-size: 15px; font-weight: 600; color: #1e293b;">Birthdays</h3>
          <button id="birthday-view-all" style="
            background: none; border: none; color: #4f46e5; font-size: 12px; font-weight: 500; cursor: pointer;
            padding: 4px 8px; border-radius: 4px; transition: background 0.2s;
          " onmouseover="this.style.background='#eef2ff'" onmouseout="this.style.background='none'">View All</button>
        </div>
        <div id="birthday-list" style="flex: 1; overflow-y: auto; font-size: 13px; color: #64748b; line-height: 1.6;">
          ${todayBirthdays.length ? todayBirthdays.map(b => `
            <div style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 8px;">
              <span style="width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; flex-shrink: 0;"></span>
              <span style="font-weight: 500; color: #1e293b;">${b.name || b.fName || b.email}</span>
              <span style="color: #f59e0b; font-size: 11px; font-weight: 600;">TODAY</span>
            </div>
          `).join('') : ''}
          ${upcomingBirthdays.length ? upcomingBirthdays.map(b => {
            const dob = new Date(b.dob);
            const thisYear = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
            const diffDays = Math.ceil((thisYear - now) / (1000 * 60 * 60 * 24));
            return `
              <div style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center;">
                <span>${b.name || b.fName || b.email}</span>
                <span style="color: #94a3b8; font-size: 12px;">in ${diffDays} day${diffDays !== 1 ? 's' : ''}</span>
              </div>
            `;
          }).join('') : ''}
          ${!todayBirthdays.length && !upcomingBirthdays.length ? '<div style="color: #94a3b8; text-align: center; padding: 20px;">No birthdays this month</div>' : ''}
        </div>
      </div>
    `;
    $('#birthday-widget-container').html(html);

    $('#birthday-view-all').on('click', () => openBirthdayModal(birthdays));
  };

  const openBirthdayModal = (birthdays) => {
    state.birthdayModalOpen = true;
    const now = getCurrentISTDate();
    const upcoming = birthdays.filter(b => {
      if (!b.dob) return false;
      const dob = new Date(b.dob);
      const thisYear = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
      const nextYear = new Date(now.getFullYear() + 1, dob.getMonth(), dob.getDate());
      const target = thisYear >= now ? thisYear : nextYear;
      const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays <= 60;
    }).sort((a, b) => {
      const ad = new Date(now.getFullYear(), new Date(a.dob).getMonth(), new Date(a.dob).getDate());
      const bd = new Date(now.getFullYear(), new Date(b.dob).getMonth(), new Date(b.dob).getDate());
      return ad - bd;
    });

    renderBirthdayModal(upcoming);
    $('#birthday-modal-overlay').fadeIn(200);
  };

  const closeBirthdayModal = () => {
    state.birthdayModalOpen = false;
    $('#birthday-modal-overlay').fadeOut(200, () => $('#birthday-modal-overlay').remove());
  };

  const renderBirthdayModal = (birthdays) => {
    const html = `
      <div id="birthday-modal-overlay" style="
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 1000;
        display: flex; align-items: center; justify-content: center; padding: 24px;
        backdrop-filter: blur(4px); animation: fadeIn 0.3s ease;
      ">
        <div style="
          background: white; border-radius: 16px; max-width: 500px; width: 100%;
          max-height: 80vh; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
          animation: modalIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        ">
          <div style="padding: 20px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
            <h2 style="margin: 0; font-size: 18px; font-weight: 600; color: #1e293b;">Upcoming Birthdays</h2>
            <button id="close-birthday-modal" style="
              background: none; border: none; font-size: 20px; color: #94a3b8; cursor: pointer;
              width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;
              transition: all 0.2s;
            " onmouseover="this.style.background='#f1f5f9'; this.style.color='#1e293b'" onmouseout="this.style.background='none'; this.style.color='#94a3b8'">×</button>
          </div>
          <div style="padding: 24px; max-height: 60vh; overflow-y: auto;">
            ${birthdays.length ? birthdays.map(b => {
              const dob = new Date(b.dob);
              const day = dob.getDate().toString().padStart(2, '0');
              const month = (dob.getMonth() + 1).toString().padStart(2, '0');
              const now = getCurrentISTDate();
              const thisYear = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
              const diffDays = Math.ceil((thisYear - now) / (1000 * 60 * 60 * 24));
              return `
                <div style="padding: 16px; margin-bottom: 12px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                    <div>
                      <div style="font-weight: 600; color: #1e293b; font-size: 15px;">${b.name || b.fName || b.email}</div>
                      <div style="font-size: 13px; color: #64748b;">${day}/${month} ${diffDays > 0 ? `· in ${diffDays} day${diffDays !== 1 ? 's' : ''}` : '· Today'}</div>
                    </div>
                    <div style="background: #fef3c7; color: #92400e; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600;">Birthday</div>
                  </div>
                  <div style="display: flex; gap: 8px;">
                    <button class="birthday-email-btn" data-email="${b.email}" style="
                      flex: 1; padding: 10px 12px; background: #4f46e5; color: white; border: none; border-radius: 8px;
                      font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.2s;
                    " onmouseover="this.style.background='#4338ca'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#4f46e5'; this.style.transform='none'">
                      Send Wish
                    </button>
                  </div>
                </div>
              `;
            }).join('') : '<div style="text-align: center; color: #94a3b8; padding: 40px;">No upcoming birthdays</div>'}
          </div>
        </div>
      </div>
    `;
    $('body').append(html);

    $('#close-birthday-modal').on('click', closeBirthdayModal);
    $('#birthday-modal-overlay').on('click', (e) => { if (e.target === e.currentTarget) closeBirthdayModal(); });
    $('.birthday-email-btn').on('click', function() {
      const email = $(this).data('email');
      window.location.href = `mailto:${email}?subject=Happy%20Birthday!&body=Wishing%20you%20a%20wonderful%20birthday!`;
      toast('Opening email client...', 'info');
    });
  };

  // --- TIME SHEET ---
  const renderTimeSheet = () => {
    const timeSheetData = TIME_SLOTS.map((slot, index) => ({
      serial: index + 1,
      timeSlot: `${formatSlotTime(slot.start)} - ${formatSlotTime(slot.end)}`,
      task: state.tasks[index] || '',
      status: state.tasks[index] ? 'Filled' : 'Not Filled'
    }));

    const html = `
      <div class="panel timesheet-panel" style="
        background: white;
        border-radius: 12px;
        padding: 0;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06);
        border: 1px solid #e2e8f0;
        height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      ">
        <div style="padding: 16px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <h3 style="margin: 0; font-size: 15px; font-weight: 600; color: #1e293b;">Time Sheet</h3>
          </div>
        </div>
        <div style="padding: 12px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;">
          <span style="font-size: 12px; font-weight: 500; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Today's Schedule</span>
        </div>
        <div style="flex: 1; overflow: auto; padding: 8px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc;">
                <th style="width: 60px; text-align: center; padding: 10px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #e2e8f0;">S.No.</th>
                <th style="padding: 10px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #e2e8f0; text-align: left;">Time Slot</th>
                <th style="padding: 10px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #e2e8f0; text-align: left;">Status</th>
                <th style="min-width: 200px; padding: 10px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #e2e8f0; text-align: left;">Task Description</th>
                <th style="width: 100px; padding: 10px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #e2e8f0; text-align: right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${timeSheetData.map((row, index) => `
                <tr style="border-bottom: 1px solid #f1f5f9; transition: background 0.15s;"
                  onmouseover="this.style.background='#fafafa'" onmouseout="this.style.background='white'">
                  <td style="text-align: center; padding: 12px 8px; font-weight: 500; color: #94a3b8;">${row.serial}</td>
                  <td style="padding: 12px 8px; color: #334155; white-space: nowrap;">${row.timeSlot}</td>
                  <td style="padding: 12px 8px;">
                    <span style="
                      display: inline-flex; align-items: center; gap: 6px;
                      padding: 4px 10px; border-radius: 9999px; font-size: 11px; font-weight: 500;
                      ${row.status === 'Filled' ? 'background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;' : 'background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0;'}
                    ">
                      ${row.status === 'Filled' ?
                        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' :
                        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
                      }
                      ${row.status}
                    </span>
                  </td>
                  <td style="padding: 12px 8px; color: #334155;">
                    ${state.editingRow === index ? `
                      <div style="display: flex; gap: 8px;">
                        <input type="text" id="timesheet-edit-input" value="${state.draftTask}" placeholder="Enter task description" style="
                          flex: 1; padding: 8px 12px; border: 1px solid #4f46e5; border-radius: 6px; font-size: 13px;
                          outline: none; box-shadow: 0 0 0 3px rgba(79,70,229,0.1);
                        " class="focus-ring">
                        <button id="timesheet-save-btn" class="timesheet-action-btn" data-index="${index}" style="
                          padding: 8px 12px; background: #10b981; color: white; border: none; border-radius: 6px;
                          font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
                        ">Save</button>
                        <button id="timesheet-cancel-btn" class="timesheet-action-btn" data-index="${index}" style="
                          padding: 8px 12px; background: #ef4444; color: white; border: none; border-radius: 6px;
                          font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
                        ">Cancel</button>
                      </div>
                    ` : `
                      <span style="${row.task ? '' : 'color: #94a3b8; font-style: italic;'}">${row.task || 'No task logged'}</span>
                    `}
                  </td>
                  <td style="padding: 12px 8px; text-align: right;">
                    ${state.editingRow === index ? '' : `
                      <button class="timesheet-edit-btn" data-index="${index}" data-task="${row.task}" style="
                        padding: 6px 12px; background: none; border: 1px solid #e2e8f0; border-radius: 6px;
                        font-size: 12px; font-weight: 500; color: #64748b; cursor: pointer;
                        transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px;
                      " onmouseover="this.style.borderColor='#4f46e5'; this.style.color='#4f46e5'; this.style.background='#eef2ff'" onmouseout="this.style.borderColor='#e2e8f0'; this.style.color='#64748b'; this.style.background='none'">
                        ${row.task ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Edit' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Task'}
                      </button>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    $('#timesheet-container').html(html);

    // Bind events
    $('.timesheet-edit-btn').on('click', function() {
      const index = parseInt($(this).data('index'));
      const task = $(this).data('task') || '';
      state.editingRow = index;
      state.draftTask = task;
      renderTimeSheet();
      setTimeout(() => $('#timesheet-edit-input').focus(), 0);
    });

    $('#timesheet-save-btn').on('click', async function() {
      const index = parseInt($(this).data('index'));
      await handleSaveTask(index);
    });

    $('#timesheet-cancel-btn').on('click', function() {
      state.editingRow = null;
      state.draftTask = '';
      renderTimeSheet();
    });

    $('#timesheet-edit-input').on('keydown', function(e) {
      if (e.key === 'Enter') {
        const index = parseInt($('#timesheet-save-btn').data('index'));
        handleSaveTask(index);
      } else if (e.key === 'Escape') {
        state.editingRow = null;
        state.draftTask = '';
        renderTimeSheet();
      }
    });

    $('#timesheet-edit-input').on('input', function() {
      state.draftTask = $(this).val();
    });
  };

  const handleSaveTask = async (index) => {
    const task = state.draftTask.trim();
    if (!task) { toast('Task description is required', 'error'); return; }
    if (index > (state.tasks?.length || 0)) { toast('Please fill the previous timeslot first', 'error'); return; }

    const action = index === (state.tasks?.length || 0) ? 'ADD' : 'EDIT';
    const payload = action === 'ADD' ? { task } : { form: { id: index, task } };

    state.savingRow = index;
    renderTimeSheet();

    try {
      const res = await apiRequest(action === 'ADD' ? '/Session-AddDailySheet' : '/Session-EditDailySheet', 'POST', payload);
      if (res.status === 200 || res.status === 201) {
        if (action === 'ADD') {
          state.tasks = [...state.tasks, task];
        } else {
          state.tasks = state.tasks.map((t, i) => i === index ? task : t);
        }
        toast(`Task ${action === 'ADD' ? 'added' : 'updated'} successfully`, 'success');
      } else {
        toast(`Failed to ${action.toLowerCase()} task`, 'error');
      }
    } catch (error) {
      toast(`Failed to ${action.toLowerCase()} task`, 'error');
    } finally {
      state.savingRow = null;
      state.editingRow = null;
      state.draftTask = '';
      renderTimeSheet();
    }
  };

  // --- TIME CLOCK (with animated glow effects matching React) ---
  const renderTimeClock = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    const isCheckedIn = !!state.logTimings.login;
    const isOnBreak = !!state.breakType;

    const breakLabel = state.breakType === 'BIO' ? 'Bio Break' : state.breakType === 'REGULAR' ? 'Break' : '';
    const breakStartTime = state.breakType === 'BIO'
      ? (state.breakTimes.bioBreaks.find(b => !b.end)?.start || '')
      : state.breakType === 'REGULAR'
        ? (state.breakTimes.breakOne.start && !state.breakTimes.breakOne.end ? state.breakTimes.breakOne.start :
           state.breakTimes.breakTwo.start && !state.breakTimes.breakTwo.end ? state.breakTimes.breakTwo.start : '')
        : '';

    const isIndigoGlow = isCheckedIn && !isOnBreak;
    const isRoseGlow = isOnBreak;

    const html = `
      <div class="panel time-clock" style="
        background: white;
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06);
        border: 1px solid #e2e8f0;
        height: 100%;
        display: flex;
        flex-direction: column;
        position: relative;
        overflow: visible;
        ${isIndigoGlow ? 'animation: denseGlowIndigo 3s ease-in-out infinite;' : ''}
        ${isRoseGlow ? 'animation: denseGlowRose 3s ease-in-out infinite;' : ''}
      ">
        ${isIndigoGlow ? `
          <div style="
            position: absolute; inset: -4px; border-radius: 20px;
            background: radial-gradient(ellipse at center, rgba(99, 102, 241, 0.15) 0%, transparent 70%);
            pointer-events: none; z-index: -1; animation: denseGlowIndigo 3s ease-in-out infinite;
          "></div>
        ` : ''}
        ${isRoseGlow ? `
          <div style="
            position: absolute; inset: -4px; border-radius: 20px;
            background: radial-gradient(ellipse at center, rgba(244, 63, 94, 0.15) 0%, transparent 70%);
            pointer-events: none; z-index: -1; animation: denseGlowRose 3s ease-in-out infinite;
          "></div>
        ` : ''}

        <div style="text-align: center; margin-bottom: 24px;">
          <div id="clock-time" style="
            font-size: 56px; font-weight: 700; color: #4f46e5; line-height: 1;
            font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Mono', monospace; letter-spacing: -2px;
          ">${timeStr}</div>
          <div style="font-size: 13px; color: #64748b; margin-top: 8px;">${dateStr}</div>
        </div>

        <div style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 20px;">
          Welcome, <strong style="color: #1e293b;">${userName}</strong>
        </div>

        ${isOnBreak ? `
          <div style="
            background: #fef3c7; border: 1px solid #fcd34d; border-radius: 12px; padding: 16px;
            margin-bottom: 20px; text-align: center; animation: pulse 2s infinite;
          ">
            <div style="display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 8px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: #f59e0b; animation: blink 1s infinite;"></span>
              <strong style="color: #92400e; font-size: 14px;">${breakLabel} Active</strong>
            </div>
            ${breakStartTime ? `<div style="font-size: 13px; color: #92400e;">Started: ${breakStartTime}</div>` : ''}
          </div>
        ` : ''}

        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${!isCheckedIn ? `
            <button id="checkin-btn" style="
              width: 100%; padding: 18px; background: linear-gradient(135deg, #10b981 0%, #059669 100%);
              color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer;
              box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4); transition: all 0.2s;
              display: flex; align-items: center; justify-content: center; gap: 10px;
            " onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(16, 185, 129, 0.5)'" onmouseout="this.style.transform='none'; this.style.boxShadow='0 4px 14px rgba(16, 185, 129, 0.4)'">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21l-2-2 2-2"/><path d="M9 11l-2-2 2-2"/><path d="M4 16l-2-2 2-2"/><path d="M20 16l-2-2 2-2"/><path d="M16 3l-2-2 2-2"/><path d="M9 3l-2-2 2-2"/><path d="M4 8l-2-2 2-2"/><path d="M20 8l-2-2 2-2"/><path d="M16 12l-2-2 2-2"/></svg>
              Check In
            </button>
          ` : !isOnBreak ? `
            <button id="checkout-btn" style="
              width: 100%; padding: 18px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
              color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer;
              box-shadow: 0 4px 14px rgba(239, 68, 68, 0.4); transition: all 0.2s;
              display: flex; align-items: center; justify-content: center; gap: 10px;
            " onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(239, 68, 68, 0.5)'" onmouseout="this.style.transform='none'; this.style.boxShadow='0 4px 14px rgba(239, 68, 68, 0.4)'">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21l-2-2 2-2"/><path d="M9 11l-2-2 2-2"/><path d="M4 16l-2-2 2-2"/><path d="M20 16l-2-2 2-2"/><path d="M16 3l-2-2 2-2"/><path d="M9 3l-2-2 2-2"/><path d="M4 8l-2-2 2-2"/><path d="M20 8l-2-2 2-2"/><path d="M16 12l-2-2 2-2"/></svg>
              Check Out
            </button>
          ` : ''}

          ${isCheckedIn && !isOnBreak ? `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <button id="meal-break-btn" style="
                padding: 16px; background: white; border: 2px solid #e2e8f0; border-radius: 12px;
                font-size: 13px; font-weight: 500; color: #334155; cursor: pointer; transition: all 0.2s;
                display: flex; flex-direction: column; align-items: center; gap: 6px;
              " onmouseover="this.style.borderColor='#4f46e5'; this.style.background='#eef2ff'; this.style.color='#4f46e5'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 20px rgba(79,70,229,0.15)'" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='white'; this.style.color='#334155'; this.style.transform='none'; this.style.boxShadow='none'">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                <span>Meal Break</span>
              </button>
              <button id="bio-break-btn" style="
                padding: 16px; background: white; border: 2px solid #e2e8f0; border-radius: 12px;
                font-size: 13px; font-weight: 500; color: #334155; cursor: pointer; transition: all 0.2s;
                display: flex; flex-direction: column; align-items: center; gap: 6px;
              " onmouseover="this.style.borderColor='#f59e0b'; this.style.background='#fffbeb'; this.style.color='#f59e0b'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 20px rgba(245,158,11,0.15)'" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='white'; this.style.color='#334155'; this.style.transform='none'; this.style.boxShadow='none'">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>Bio Break</span>
              </button>
            </div>
          ` : ''}

          ${isOnBreak ? `
            <button id="end-break-btn" style="
              width: 100%; padding: 16px; background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%);
              color: white; border: none; border-radius: 12px; font-size: 14px; font-weight: 600; cursor: pointer;
              box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4); transition: all 0.2s;
            " onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(79, 70, 229, 0.5)'" onmouseout="this.style.transform='none'; this.style.boxShadow='0 4px 14px rgba(79, 70, 229, 0.4)'">
              End ${breakLabel}
            </button>
          ` : ''}
        </div>

        <div style="margin-top: auto; padding-top: 20px; border-top: 1px solid #e2e8f0;">
          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px;">
            <span style="color: #64748b;">Total Working Time</span>
            <strong id="total-work-time" style="color: #1e293b; font-variant-numeric: tabular-nums; font-size: 16px;">${state.totalWorkingTime}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; margin-top: 8px;">
            <span style="color: #64748b;">Session Started</span>
            <strong style="color: #1e293b;">${state.logTimings.login || '--:--'}</strong>
          </div>
        </div>
      </div>
    `;
    $('#timeclock-container').html(html);

    // Bind events
    $('#checkin-btn').on('click', handleCheckIn);
    $('#checkout-btn').on('click', handleCheckOut);
    $('#meal-break-btn').on('click', () => openBreakActionModal('breakOne'));
    $('#bio-break-btn').on('click', () => openBreakActionModal('bio'));
    $('#end-break-btn').on('click', handleEndBreak);
  };

  const handleCheckIn = async () => {
    try {
      const res = await apiRequest('/Session-Start', 'POST');
      if (res.status === 200) {
        state.logTimings.login = res.data.time;
        toast('Checked in successfully!', 'success');
        await fetchSessionData();
      } else {
        toast('Check-in failed', 'error');
      }
    } catch (error) {
      toast('Check-in failed', 'error');
    }
  };

  const handleCheckOut = async () => {
    try {
      const res = await apiRequest('/Session-Out', 'POST');
      if (res.status === 200) {
        state.logTimings.logout = res.data.time;
        toast('Checked out successfully. Have a great evening!', 'success');
        await fetchSessionData();
      } else {
        toast('Check-out failed', 'error');
      }
    } catch (error) {
      toast('Check-out failed', 'error');
    }
  };

  const openBreakActionModal = (type) => {
    state.breakActionType = type;
    state.breakActionModalOpen = true;
    renderBreakActionModal();
    $('#break-action-modal-overlay').fadeIn(200);
  };

  const closeBreakActionModal = () => {
    state.breakActionModalOpen = false;
    state.breakActionType = null;
    $('#break-action-modal-overlay').fadeOut(200, () => $('#break-action-modal-overlay').remove());
  };

  const renderBreakActionModal = () => {
    const isBio = state.breakActionType === 'bio';
    const title = isBio ? 'Start Bio Break' : 'Start Meal Break';
    const icon = isBio
      ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
      : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>';

    const html = `
      <div id="break-action-modal-overlay" style="
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 1000;
        display: flex; align-items: center; justify-content: center; padding: 24px;
        backdrop-filter: blur(4px); animation: fadeIn 0.3s ease;
      ">
        <div style="
          background: white; border-radius: 16px; max-width: 420px; width: 100%;
          box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: modalIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        ">
          <div style="padding: 24px; text-align: center;">
            <div style="width: 64px; height: 64px; border-radius: 50%; background: ${isBio ? '#fffbeb' : '#eef2ff'}; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">${icon}</div>
            <h2 style="margin: 0 0 8px; font-size: 18px; font-weight: 600; color: #1e293b;">${title}</h2>
            <p style="margin: 0; font-size: 14px; color: #64748b;">${isBio ? 'Take a short bio break. You\'ll be back in a few minutes.' : 'Take your meal break. Enjoy your meal!'}</p>
          </div>
          <div style="padding: 0 24px 24px; display: flex; gap: 12px;">
            <button id="confirm-break-btn" style="
              flex: 1; padding: 14px; background: ${isBio ? '#f59e0b' : '#4f46e5'}; color: white; border: none; border-radius: 10px;
              font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s;
            " onmouseover="this.style.opacity='0.9'; this.style.transform='translateY(-1px)'" onmouseout="this.style.opacity='1'; this.style.transform='none'">${isBio ? 'Start Bio Break' : 'Start Meal Break'}</button>
            <button id="cancel-break-btn" style="
              flex: 1; padding: 14px; background: #f1f5f9; color: #64748b; border: none; border-radius: 10px;
              font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s;
            " onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'">Cancel</button>
          </div>
        </div>
      </div>
    `;
    $('body').append(html);

    $('#confirm-break-btn').on('click', handleStartBreak);
    $('#cancel-break-btn').on('click', closeBreakActionModal);
    $('#break-action-modal-overlay').on('click', (e) => { if (e.target === e.currentTarget) closeBreakActionModal(); });
  };

  const handleStartBreak = async () => {
    const type = state.breakActionType;
    closeBreakActionModal();

    try {
      if (type === 'bio') {
        const res = await apiRequest('/Session-BreakBioIn', 'POST');
        if (res.status === 200) {
          state.breakType = 'BIO';
          state.breakTimes.bioBreaks.push({ start: res.data.breakTime, end: null });
          if (res.data.logEntry) state.logger = [...(state.logger || []), res.data.logEntry];
          toast('Bio Break Started Successfully', 'success');
        } else {
          toast('Could not start Bio Break', 'error');
        }
      } else {
        const res = await apiRequest('/Session-BreakStart', 'POST');
        if (res.status === 200) {
          state.breakType = 'REGULAR';
          const currentTime = new Date().toLocaleTimeString().replace(/(AM|PM)/, '').trim();
          if (!state.breakTimes.breakOne.start) {
            state.breakTimes.breakOne.start = currentTime;
          } else if (!state.breakTimes.breakTwo.start) {
            state.breakTimes.breakTwo.start = currentTime;
          }
          toast('Break Started Successfully', 'success');
        } else {
          toast('Could not start break', 'error');
        }
      }
      await fetchSessionData();
    } catch (error) {
      toast('Failed to start break', 'error');
    }
  };

  const handleEndBreak = async () => {
    try {
      if (state.breakType === 'BIO') {
        const res = await apiRequest('/Session-BreakBioOut', 'POST');
        if (res.status === 200) {
          state.breakType = null;
          state.breakTimes.bioBreaks = state.breakTimes.bioBreaks.map(b =>
            !b.end ? { ...b, end: res.data.breakTime } : b
          );
          toast('Bio Break Ended Successfully', 'success');
        }
      } else if (state.breakType === 'REGULAR') {
        const res = await apiRequest('/Session-BreakEnd', 'POST');
        if (res.status === 200) {
          state.breakType = null;
          const currentTime = new Date().toLocaleTimeString().replace(/(AM|PM)/, '').trim();
          if (state.breakTimes.breakOne.start && !state.breakTimes.breakOne.end) {
            state.breakTimes.breakOne.end = currentTime;
          } else if (state.breakTimes.breakTwo.start && !state.breakTimes.breakTwo.end) {
            state.breakTimes.breakTwo.end = currentTime;
          }
          toast('Break Ended Successfully', 'success');
        }
      }
      await fetchSessionData();
    } catch (error) {
      toast('Could not end break', 'error');
    }
  };

  // --- BREAK STATUS (with detailed modal matching React) ---
  const renderBreakStatus = () => {
    const statusColors = {
      ACTIVE: { bg: '#ecfdf5', border: '#a7f3d0', text: '#047857', dot: '#10b981', label: 'Active' },
      BIO: { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', dot: '#f59e0b', label: 'Bio Break' },
      REGULAR: { bg: '#fef3c7', border: '#fcd34d', text: '#92400e', dot: '#f59e0b', label: 'On Break' },
      IDLE: { bg: '#fef2f2', border: '#fecaca', text: '#b91c1c', dot: '#ef4444', label: 'Idle' },
      null: { bg: '#ecfdf5', border: '#a7f3d0', text: '#047857', dot: '#10b981', label: 'Active' }
    };

    const status = state.breakType || 'ACTIVE';
    const colors = statusColors[status] || statusColors.ACTIVE;

    const breakDetails = [];
    if (state.breakTimes.breakOne.start) {
      breakDetails.push({ name: 'Break 1', start: state.breakTimes.breakOne.start, end: state.breakTimes.breakOne.end, type: 'regular' });
    }
    if (state.breakTimes.breakTwo.start) {
      breakDetails.push({ name: 'Break 2', start: state.breakTimes.breakTwo.start, end: state.breakTimes.breakTwo.end, type: 'regular' });
    }
    state.breakTimes.bioBreaks.forEach((b, i) => {
      if (b.start) breakDetails.push({ name: `Bio Break ${i + 1}`, start: b.start, end: b.end, type: 'bio' });
    });

    const html = `
      <div class="panel break-status" style="
        background: white;
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06);
        border: 1px solid #e2e8f0;
        height: 100%;
        display: flex;
        flex-direction: column;
      ">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <h3 style="margin: 0; font-size: 15px; font-weight: 600; color: #1e293b;">Break Status</h3>
          <button id="break-details-btn" style="
            background: none; border: none; color: #4f46e5; font-size: 12px; font-weight: 500; cursor: pointer;
            padding: 4px 8px; border-radius: 4px; transition: background 0.2s;
          " onmouseover="this.style.background='#eef2ff'" onmouseout="this.style.background='none'">Details</button>
        </div>

        <div style="
          background: ${colors.bg}; border: 1px solid ${colors.border}; border-radius: 12px; padding: 20px;
          text-align: center; margin-bottom: 20px;
        ">
          <div style="display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 12px;">
            <span style="width: 12px; height: 12px; border-radius: 50%; background: ${colors.dot}; ${state.breakType ? 'animation: pulse 2s infinite;' : ''}"></span>
            <strong style="color: ${colors.text}; font-size: 16px;">${colors.label}</strong>
          </div>
          ${state.breakType && breakDetails.length > 0 ? `
            <div style="font-size: 13px; color: ${colors.text};">
              ${breakDetails.filter(b => b.start && !b.end).map(b => `Started: ${b.start}`).join(' | ')}
            </div>
          ` : ''}
        </div>

        <div style="flex: 1; overflow-y: auto;">
          <div style="font-size: 13px; color: #64748b; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span>Total Working Time</span>
              <strong id="break-total-time" style="color: #1e293b; font-variant-numeric: tabular-nums; font-size: 16px;">${state.totalWorkingTime}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
              <span>Session Started</span>
              <strong style="color: #1e293b;">${state.logTimings.login || '--:--'}</strong>
            </div>
          </div>

          ${breakDetails.length > 0 ? `
            <div style="font-size: 12px; color: #64748b;">
              <div style="font-weight: 600; color: #334155; margin-bottom: 12px;">Break History</div>
              ${breakDetails.map(b => `
                <div style="padding: 10px 12px; margin-bottom: 8px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <span style="font-weight: 500; color: #1e293b;">${b.name}</span>
                    <span style="font-size: 11px; color: ${b.end ? '#10b981' : '#f59e0b'}; font-weight: 500;">${b.end ? 'Completed' : 'Active'}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 11px; color: #64748b;">
                    <span>Start: ${b.start || '--'}</span>
                    <span>End: ${b.end || '--'}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div style="text-align: center; color: #94a3b8; padding: 20px; font-size: 13px;">No breaks taken yet</div>'}
        </div>
      </div>
    `;
    $('#breakstatus-container').html(html);

    $('#break-details-btn').on('click', openBreakDetailsModal);
  };

  const openBreakDetailsModal = () => {
    state.breakModalOpen = true;
    renderBreakDetailsModal();
    $('#break-details-modal-overlay').fadeIn(200);
  };

  const closeBreakDetailsModal = () => {
    state.breakModalOpen = false;
    $('#break-details-modal-overlay').fadeOut(200, () => $('#break-details-modal-overlay').remove());
  };

  const renderBreakDetailsModal = () => {
    const breakDetails = [];
    if (state.breakTimes.breakOne.start) breakDetails.push({ name: 'Break 1', start: state.breakTimes.breakOne.start, end: state.breakTimes.breakOne.end, type: 'regular' });
    if (state.breakTimes.breakTwo.start) breakDetails.push({ name: 'Break 2', start: state.breakTimes.breakTwo.start, end: state.breakTimes.breakTwo.end, type: 'regular' });
    state.breakTimes.bioBreaks.forEach((b, i) => {
      if (b.start) breakDetails.push({ name: `Bio Break ${i + 1}`, start: b.start, end: b.end, type: 'bio' });
    });

    const completedBreaks = breakDetails.filter(b => b.end).length;
    const activeBreaks = breakDetails.filter(b => b.start && !b.end).length;

    const html = `
      <div id="break-details-modal-overlay" style="
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 1000;
        display: flex; align-items: center; justify-content: center; padding: 24px;
        backdrop-filter: blur(4px); animation: fadeIn 0.3s ease;
      ">
        <div style="
          background: white; border-radius: 16px; max-width: 600px; width: 100%;
          max-height: 85vh; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
          animation: modalIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column;
        ">
          <div style="padding: 20px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
            <h2 style="margin: 0; font-size: 18px; font-weight: 600; color: #1e293b;">Break Details</h2>
            <button id="close-break-details-modal" style="
              background: none; border: none; font-size: 20px; color: #94a3b8; cursor: pointer;
              width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;
              transition: all 0.2s;
            " onmouseover="this.style.background='#f1f5f9'; this.style.color='#1e293b'" onmouseout="this.style.background='none'; this.style.color='#94a3b8'">×</button>
          </div>

          <div style="padding: 24px; overflow-y: auto; flex: 1;">
            <!-- Stats Cards -->
            <div style="margin-bottom: 24px; padding: 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; text-align: center;">
                <div>
                  <div style="font-size: 28px; font-weight: 700; color: #4f46e5;">${state.totalWorkingTime}</div>
                  <div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Total Working Time</div>
                </div>
                <div>
                  <div style="font-size: 28px; font-weight: 700; color: #10b981;">${completedBreaks}</div>
                  <div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Completed Breaks</div>
                </div>
                <div>
                  <div style="font-size: 28px; font-weight: 700; color: ${activeBreaks > 0 ? '#f59e0b' : '#10b981'};">${activeBreaks}</div>
                  <div style="font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Active Break</div>
                </div>
              </div>
            </div>

            <!-- Activity Logger (LiveTraceStack) -->
            ${state.logger && state.logger.length > 0 ? `
              <div style="margin-bottom: 24px;">
                <div style="font-weight: 600; color: #1e293b; margin-bottom: 12px; font-size: 14px;">Activity Logger</div>
                <div style="max-height: 300px; overflow-y: auto; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
                  ${state.logger.map((log, i) => `
                    <div style="padding: 12px 16px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; ${i === state.logger.length - 1 ? 'border-bottom: none;' : ''}">
                      <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="width: 8px; height: 8px; border-radius: 50%; background: ${log.type === 'break' ? '#f59e0b' : log.type === 'checkin' ? '#10b981' : '#4f46e5'};"></span>
                        <span style="font-size: 13px; color: #334155;">${log.message || log.action || 'Activity'}</span>
                      </div>
                      <span style="font-size: 12px; color: #94a3b8;">${log.time || ''}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Break Timeline (BreakTimeline) -->
            <div>
              <div style="font-weight: 600; color: #1e293b; margin-bottom: 12px; font-size: 14px;">Break Timeline</div>
              ${breakDetails.length > 0 ? `
                <div style="display: flex; flex-direction: column; gap: 12px;">
                  ${breakDetails.map((b, i) => `
                    <div style="display: flex; gap: 12px; position: relative;">
                      <div style="width: 2px; flex: 1; background: ${i < breakDetails.length - 1 ? '#e2e8f0' : 'transparent'};"></div>
                      <div style="position: relative; z-index: 1;">
                        <div style="width: 14px; height: 14px; border-radius: 50%; background: ${b.type === 'bio' ? '#f59e0b' : '#4f46e5'}; border: 3px solid white; box-shadow: 0 0 0 2px ${b.type === 'bio' ? '#f59e0b' : '#4f46e5'};"></div>
                      </div>
                      <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 500; color: #1e293b; font-size: 13px;">${b.name}</div>
                        <div style="font-size: 12px; color: #64748b; display: flex; gap: 16px; margin-top: 4px;">
                          <span>Start: ${b.start || '--'}</span>
                          <span>End: ${b.end || 'Ongoing'}</span>
                        </div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : '<div style="text-align: center; color: #94a3b8; padding: 40px;">No break history</div>'}
            </div>
          </div>
        </div>
      </div>
    `;
    $('body').append(html);

    $('#close-break-details-modal').on('click', closeBreakDetailsModal);
    $('#break-details-modal-overlay').on('click', (e) => { if (e.target === e.currentTarget) closeBreakDetailsModal(); });
  };

  // ============================================
  // DATA FETCHING (with streaming support)
  // ============================================
  const fetchSessionData = async () => {
    state.isLoading = true;
    state.isSessionLoading = true;
    state.isBirthdaysLoading = true;
    try {
      // Try streaming endpoint first
      const response = await fetch(`${apiBase}/Session-StreamView`, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const payload = JSON.parse(line);
              if (payload.event === 'session') {
                const data = payload.data;
                state.tasks = data.tasks || [];
                state.totalWorkingTime = data.totalTime || '00:00:00';
                state.logTimings = { login: data.logTime, logout: data.logoutTime };
                state.breakType = data.breakType;
                state.breakTimes = {
                  bioBreaks: data.bioBreaks || [],
                  breakOne: data.breakOne || {},
                  breakTwo: data.breakTwo || {},
                };
                state.inMeeting = data.inMeeting || false;
                state.meetingTimes = data.meeting || [];
                state.logger = data.logger || null;
                state.isSessionLoading = false;
              }
              if (payload.event === 'birthdays') {
                state.birthdays = payload.data.birthdays || [];
                state.isBirthdaysLoading = false;
              }
            } catch (e) {
              console.error('Stream parse error:', e);
            }
          }
        }
      } else {
        // Fallback to regular endpoint
        const res = await apiRequest('/Session-Show');
        state.tasks = res.data.tasks || [];
        state.totalWorkingTime = res.data.totalTime || '00:00:00';
        state.lateArrivals = res.data.lateArrivals || 0;
        state.onLeave = res.data.onLeave || false;
        state.logTimings = { login: res.data.logTime, logout: res.data.logoutTime };
        state.breakType = res.data.breakType;
        state.breakTimes = {
          bioBreaks: res.data.bioBreaks || [],
          breakOne: res.data.breakOne || {},
          breakTwo: res.data.breakTwo || {},
        };
        state.inMeeting = res.data.inMeeting || false;
        state.logger = res.data.logger || null;
        state.meetingTimes = res.data.meeting || [];
        state.birthdays = res.data.birthdays || [];
        state.isLoading = false;
        state.isBirthdaysLoading = false;
        state.isSessionLoading = false;
      }
    } catch (error) {
      console.error('Fetch error:', error);
      state.isLoading = false;
      state.isBirthdaysLoading = false;
      state.isSessionLoading = false;
    }
    renderAll();
  };

  const renderAll = () => {
    renderHolidayCalendar();
    renderBirthdayWidget(state.birthdays);
    renderTimeSheet();
    renderTimeClock();
    renderBreakStatus();
  };

  // ============================================
  // INITIALIZE
  // ============================================
  $('#main-content').html(`
    <div class="dashboard-container" style="
      padding: 24px 32px;
      background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
      min-height: 100vh;
    ">
      <!-- Loading Skeleton -->
      <div id="dashboard-skeleton" style="display: none;">
        <div class="skeleton" style="height: 40px; width: 200px; border-radius: 12px; margin-bottom: 24px;"></div>
        <div class="dashboard-grid" style="display: grid; grid-template-columns: 1fr; gap: 24px;">
          @media (min-width: 1280px) { .dashboard-grid { grid-template-columns: repeat(12, 1fr) !important; } }
          <div class="skeleton" style="height: 500px; border-radius: 12px; grid-column: span 12;"></div>
          <div class="skeleton" style="height: 500px; border-radius: 12px; grid-column: span 12;"></div>
        </div>
      </div>

      <!-- Main Dashboard Content -->
      <div id="dashboard-content" style="opacity: 0; transform: translateY(10px); transition: opacity 0.3s ease, transform 0.3s ease;">
        <div class="dashboard-grid" style="
          display: grid;
          grid-template-columns: 1fr;
          gap: 24px;
        ">
          @media (min-width: 1280px) {
            .dashboard-grid { grid-template-columns: repeat(12, 1fr) !important; }
          }

          <!-- Left Column: Tasks & Arrivals (8 cols on xl) -->
          <div class="left-column" style="
            grid-column: span 12;
            display: flex;
            flex-direction: column;
            gap: 24px;
          ">
            @media (min-width: 1280px) {
              .left-column { grid-column: span 8 !important; }
            }

            <!-- Holiday Calendar & Birthday Widget Row -->
            <div class='flex justify-around' style="
              display: grid;
              grid-template-columns: 1fr;
              gap: 16px;
            ">
              @media (min-width: 768px) {
                .flex.justify-around { grid-template-columns: 1fr 1fr !important; }
              }

              <!-- Holiday Calendar -->
              <div id="holiday-calendar-container"></div>

              <!-- Birthday Widget -->
              <div id="birthday-widget-container"></div>
            </div>

            <!-- TimeSheet -->
            <div id="timesheet-container"></div>
          </div>

          <!-- Right Column: Time Tracking & Clock (4 cols on xl) -->
          <div class="right-column" style="
            grid-column: span 12;
            display: flex;
            flex-direction: column;
            gap: 24px;
          ">
            @media (min-width: 1280px) {
              .right-column { grid-column: span 4 !important; }
            }

            <!-- Time Clock -->
            <div id="timeclock-container"></div>

            <!-- Break Status -->
            <div id="breakstatus-container"></div>
          </div>
        </div>
      </div>

      <style>
        @media (min-width: 1280px) {
          .dashboard-grid { grid-template-columns: repeat(12, 1fr) !important; }
          .left-column { grid-column: span 8 !important; }
          .right-column { grid-column: span 4 !important; }
        }
        @media (min-width: 768px) and (max-width: 1279px) {
          .holiday-birthday-row { grid-template-columns: 1fr 1fr !important; }
        }

        /* Entrance animations for components */
        .panel {
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .left-column .panel:nth-child(1) { animation-delay: 0ms; }
        .left-column .panel:nth-child(2) { animation-delay: 50ms; }
        .left-column .panel:nth-child(3) { animation-delay: 100ms; }
        .right-column .panel:nth-child(1) { animation-delay: 150ms; }
        .right-column .panel:nth-child(2) { animation-delay: 200ms; }

        /* Skeleton loading */
        .skeleton {
          background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: 12px;
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Modal animations */
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Clock pulse when on break */
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
          50% { box-shadow: 0 0 0 10px rgba(245, 158, 11, 0); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        /* Dense glow animations */
        @keyframes denseGlowIndigo {
          0%, 100% { box-shadow: 0 0 30px 5px rgba(99, 102, 241, 0.25), 0 0 60px 10px rgba(99, 102, 241, 0.15); }
          50% { box-shadow: 0 0 50px 15px rgba(99, 102, 241, 0.4), 0 0 100px 20px rgba(99, 102, 241, 0.25); }
        }
        @keyframes denseGlowRose {
          0%, 100% { box-shadow: 0 0 30px 5px rgba(244, 63, 94, 0.25), 0 0 60px 10px rgba(244, 63, 94, 0.15); }
          50% { box-shadow: 0 0 50px 15px rgba(244, 63, 94, 0.4), 0 0 100px 20px rgba(244, 63, 94, 0.25); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Input focus styles */
        .focus-ring:focus { outline: none; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2); }
        .focus-ring-error:focus { outline: none; box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2); }

        /* Custom scrollbar */
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

        /* Toast stacking */
        .toast-item { transition: bottom 0.2s ease; }
      </style>
    </div>
  `);

  // Show skeleton, hide content initially
  $('#dashboard-skeleton').show();
  $('#dashboard-content').hide();

  // Start clock update
  const updateClock = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    $('#clock-time').text(timeStr);
  };
  updateClock();
  const clockInterval = setInterval(() => {
    if (!$('#clock-time').length) return clearInterval(clockInterval);
    updateClock();
  }, 1000);

  // Animate content in after data loads
  const showContent = () => {
    $('#dashboard-skeleton').hide();
    $('#dashboard-content').show();
    requestAnimationFrame(() => {
      $('#dashboard-content').css({ opacity: 1, transform: 'translateY(0)' });
    });
  };

  // Fetch initial data
  fetchSessionData().then(showContent);

  // Cleanup on page unload
  $(window).on('beforeunload', () => {
    clearInterval(clockInterval);
  });
};