import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarClock, Bell } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Calendar({ applications, onView }) {
  const today = new Date();
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });

  // Index events by day
  const eventsByDay = useMemo(() => {
    const map = {};
    applications.forEach((app) => {
      if (app.interview?.date) {
        const d = new Date(app.interview.date);
        const k = dayKey(d);
        (map[k] ||= []).push({ app, type: 'interview', time: d });
      }
      if (app.followUpDate) {
        const d = new Date(app.followUpDate + 'T00:00:00');
        const k = dayKey(d);
        (map[k] ||= []).push({ app, type: 'followup', time: d });
      }
    });
    Object.values(map).forEach((list) => list.sort((a, b) => a.time - b.time));
    return map;
  }, [applications]);

  // Build grid: weeks of 7 days covering the month
  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1);
    const startOffset = first.getDay(); // 0=Sun
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const prevMonthDays = new Date(view.year, view.month, 0).getDate();

    const result = [];
    // leading days from previous month
    for (let i = startOffset - 1; i >= 0; i--) {
      result.push({ date: new Date(view.year, view.month - 1, prevMonthDays - i), outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      result.push({ date: new Date(view.year, view.month, d), outside: false });
    }
    // trailing days to complete last week
    while (result.length % 7 !== 0) {
      const last = result[result.length - 1].date;
      result.push({ date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1), outside: true });
    }
    return result;
  }, [view]);

  const goMonth = (delta) => {
    setView((v) => {
      const d = new Date(v.year, v.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const goToday = () => setView({ year: today.getFullYear(), month: today.getMonth() });
  const isCurrentMonth = view.year === today.getFullYear() && view.month === today.getMonth();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Calendar</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Interviews and follow-up reminders.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={goToday} disabled={isCurrentMonth}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors">
            Today
          </button>
          <button onClick={() => goMonth(-1)} aria-label="Previous month"
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-slate-900 dark:text-white min-w-[140px] text-center">
            {MONTHS[view.month]} {view.year}
          </span>
          <button onClick={() => goMonth(1)} aria-label="Next month"
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Interview</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Follow-up</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-200 dark:bg-indigo-400" /> Today</span>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
              {d}
            </div>
          ))}
        </div>
        {/* Day cells */}
        <div className="grid grid-cols-7">
          {cells.map(({ date, outside }, i) => {
            const k = dayKey(date);
            const dayEvents = eventsByDay[k] || [];
            const isToday = k === dayKey(today);
            const isCurrentMonthDay = !outside;
            return (
              <div
                key={i}
                className={`min-h-[90px] sm:min-h-[110px] border-b border-r border-slate-100 dark:border-slate-700/60 p-1.5 ${
                  outside ? 'bg-slate-50/50 dark:bg-slate-800/40' : ''
                } ${isToday ? 'bg-indigo-50/60 dark:bg-indigo-500/10' : ''}`}
              >
                <div className={`text-xs font-medium mb-1 ${
                  isToday
                    ? 'w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center'
                    : outside
                      ? 'text-slate-300 dark:text-slate-600'
                      : 'text-slate-600 dark:text-slate-300'
                }`}>
                  {date.getDate()}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((ev, j) => (
                    <button
                      key={j}
                      onClick={() => onView?.(ev.app)}
                      className={`w-full text-left text-[11px] leading-tight px-1.5 py-1 rounded truncate font-medium transition-opacity hover:opacity-80 ${
                        ev.type === 'interview'
                          ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                          : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      }`}
                      title={`${ev.type === 'interview' ? 'Interview' : 'Follow-up'}: ${ev.app.company}`}
                    >
                      {ev.type === 'interview' ? <CalendarClock className="w-3 h-3 inline mr-1 -mt-0.5" /> : <Bell className="w-3 h-3 inline mr-1 -mt-0.5" />}
                      {ev.app.company}
                    </button>
                  ))}
                  {dayEvents.length > 3 && (
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 px-1">+{dayEvents.length - 3} more</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Calendar;
