import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertTriangle } from 'lucide-react';
import { getTodayISO, isTaskCompleted, isTaskOverdue, resolveTaskStatusMeta } from './workUtils';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function WorkCalendarView({
  tasks = [],
  lists = [],
  projectsById = new Map(),
  onSelectTask,
  onUpdateTask
}) {
  const today = new Date();
  const [cursorYear, setCursorYear] = useState(today.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(today.getMonth());
  const [dragOverDayISO, setDragOverDayISO] = useState(null);

  const listsById = useMemo(() => new Map((lists || []).map((l) => [l.id, l])), [lists]);
  const todayISO = getTodayISO();

  const tasksByDate = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      if (!t || t.archived === true || !t.dueDate) continue;
      const iso = String(t.dueDate).slice(0, 10);
      const arr = map.get(iso) || [];
      arr.push(t);
      map.set(iso, arr);
    }
    return map;
  }, [tasks]);

  const unscheduledTasks = useMemo(
    () => tasks.filter((t) => t && t.archived !== true && !t.dueDate && !t.parentTaskId),
    [tasks]
  );

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(cursorYear, cursorMonth, 1));
    const firstDow = firstOfMonth.getUTCDay(); // 0=Sun..6=Sat
    const mondayOffset = firstDow === 0 ? -6 : 1 - firstDow;
    const gridStart = new Date(Date.UTC(cursorYear, cursorMonth, 1 + mondayOffset));

    const cells = [];
    for (let i = 0; i < 42; i += 1) {
      const cellDate = new Date(gridStart);
      cellDate.setUTCDate(gridStart.getUTCDate() + i);
      const iso = cellDate.toISOString().slice(0, 10);
      cells.push({
        iso,
        dayNum: cellDate.getUTCDate(),
        inMonth: cellDate.getUTCMonth() === cursorMonth
      });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const goPrevMonth = () => {
    if (cursorMonth === 0) {
      setCursorYear((y) => y - 1);
      setCursorMonth(11);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (cursorMonth === 11) {
      setCursorYear((y) => y + 1);
      setCursorMonth(0);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setCursorYear(now.getFullYear());
    setCursorMonth(now.getMonth());
  };

  const handleDropOnDay = (dayISO, e) => {
    e.preventDefault();
    setDragOverDayISO(null);
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      onUpdateTask?.(task, { dueDate: dayISO });
    }
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#0c1017] border border-slate-800">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-orange-400" />
          <h2 className="text-sm font-bold text-slate-100 text-pretty">
            {MONTH_NAMES[cursorMonth]} {cursorYear}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-slate-700 text-slate-300"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="px-4 py-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-orange-500 text-xs font-semibold text-slate-200 leading-none"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-slate-700 text-slate-300"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <div className="xl:col-span-3 rounded-xl bg-[#0c1017] border border-slate-800 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-800 bg-[#0f1422]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2 text-center text-xs font-mono font-bold text-slate-400 border-r last:border-r-0 border-slate-800"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {calendarCells.map((cell) => {
              const dayTasks = tasksByDate.get(cell.iso) || [];
              const isToday = cell.iso === todayISO;
              const isDropTarget = dragOverDayISO === cell.iso;

              return (
                <div
                  key={cell.iso}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverDayISO !== cell.iso) setDragOverDayISO(cell.iso);
                  }}
                  onDragLeave={(e) => {
                    if (e.currentTarget.contains(e.relatedTarget)) return;
                    setDragOverDayISO(null);
                  }}
                  onDrop={(e) => handleDropOnDay(cell.iso, e)}
                  className={`min-h-[112px] p-2 border-r border-b border-slate-800 space-y-2 transition-colors ${
                    isDropTarget
                      ? 'bg-orange-500/15'
                      : cell.inMonth
                      ? 'bg-[#0c1017]'
                      : 'bg-[#080b11] opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-mono font-bold px-2 py-2 rounded leading-none ${
                        isToday
                          ? 'bg-orange-600 text-white'
                          : cell.inMonth
                          ? 'text-slate-300'
                          : 'text-slate-600'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[10px] font-mono text-slate-500">{dayTasks.length}</span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {dayTasks.slice(0, 4).map((task) => {
                      const overdue = isTaskOverdue(task, todayISO);
                      const completed = isTaskCompleted(task);
                      const stMeta = resolveTaskStatusMeta(task, listsById);
                      const isTaxOrContent =
                        task.type === 'tax_filing' || task.type === 'content_piece';

                      return (
                        <button
                          key={task.id}
                          type="button"
                          draggable={true}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onClick={() => onSelectTask?.(task)}
                          className={`w-full text-left px-2 py-2 rounded-lg border text-[11px] leading-tight truncate block cursor-grab active:cursor-grabbing ${
                            overdue
                              ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                              : completed
                              ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300 line-through'
                              : isTaxOrContent
                              ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                              : 'bg-[#0f1422] border-slate-700 text-slate-200 hover:border-orange-500'
                          }`}
                          style={{ borderLeftWidth: '3px', borderLeftColor: stMeta.color || '#FF6B00' }}
                          title={`${task.title} (${projectsById.get(task.proyectoId)?.cliente?.empresa || ''})`}
                        >
                          {overdue && <AlertTriangle className="w-3 h-3 inline mr-2 text-rose-400" />}
                          {task.title}
                        </button>
                      );
                    })}
                    {dayTasks.length > 4 && (
                      <span className="block text-[10px] font-mono text-slate-400 px-2">
                        +{dayTasks.length - 4} más
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Unscheduled tasks tray to drag onto calendar */}
        <aside className="rounded-xl bg-[#0c1017] border border-slate-800 p-4 space-y-4">
          <header className="pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
              Sin Fecha Programada ({unscheduledTasks.length})
            </h3>
            <p className="text-[11px] text-slate-400 mt-2 max-w-prose">
              Arrastra una tarea hacia cualquier día del calendario para asignar su fecha límite.
            </p>
          </header>

          <div className="space-y-2 max-h-[540px] overflow-y-auto">
            {unscheduledTasks.map((task) => (
              <div
                key={task.id}
                draggable={true}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', task.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onClick={() => onSelectTask?.(task)}
                className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-orange-500 text-xs text-slate-200 cursor-grab active:cursor-grabbing"
              >
                <p className="font-semibold truncate">{task.title}</p>
                <span className="text-[10px] font-mono text-slate-500">
                  {projectsById.get(task.proyectoId)?.cliente?.empresa || 'Proyecto'}
                </span>
              </div>
            ))}
            {unscheduledTasks.length === 0 && (
              <p className="text-xs text-slate-500">Todas las tareas tienen fecha asignada.</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
