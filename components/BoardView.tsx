"use client";

import { compareTasksInList, presentStatuses, showGroupProgress, sortWithMode, statusToneVar, tasksInStatus, groupProgress } from "@lib/derive";
import { statusLabel, type ResolvedLocale } from "@lib/i18n";
import type { SortMode, Task } from "@lib/types";
import { EmptyState, ProgressBar, TaskCard } from "./ui";

export default function BoardView({
  tasks,
  locale,
  sortMode = "default",
  nowMs = 0,
  showProgress = true,
  showReferenceProgress = true,
  onOpenTask,
}: {
  tasks: Task[];
  locale: ResolvedLocale;
  /** Global ordering chosen in the filter menu (`default` | `dueAsc` | `dueDesc`). */
  sortMode?: SortMode;
  /** Payload clock — a past due date is only highlighted when it is known. */
  nowMs?: number;
  showProgress?: boolean;
  /** Also draw bars on tasks with status `reference`. */
  showReferenceProgress?: boolean;
  /** Opens the task modal. */
  onOpenTask?: (task: Task) => void;
}) {
  const tr = locale.dict;
  const statuses = presentStatuses(tasks);

  if (!tasks.length) {
    return <EmptyState title={tr.noTasks} hint={tr.noTasksHint} />;
  }

  return (
    <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2 sm:gap-4">
      {statuses.map((status) => {
        const items = sortWithMode(tasksInStatus(tasks, status), sortMode, compareTasksInList);
        const avg = groupProgress(items);
        const tone = statusToneVar(status);

        return (
          <section
            key={status}
            className="flex h-full min-w-[260px] flex-1 flex-col rounded-2xl border border-line bg-surface-2/60 p-3"
          >
            <header className="mb-3 shrink-0 px-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="h-2 w-2 rounded-full" style={{ background: tone }} />
                  {statusLabel(status, locale)}
                </h3>
                <span className="tnum rounded-full bg-surface px-2 py-0.5 text-[11px] text-muted">
                  {items.length}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {showGroupProgress(items, showProgress, showReferenceProgress) ? (
                  <>
                    <ProgressBar value={avg} tone={tone} />
                    <span className="tnum w-9 shrink-0 text-right text-[11px] text-muted">
                      {Math.round(avg * 100)}%
                    </span>
                  </>
                ) : null}
              </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain">
              {items.length ? (
                items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    locale={locale}
                    nowMs={nowMs}
                    showProgress={showProgress}
                    showReferenceProgress={showReferenceProgress}
                    onOpen={onOpenTask ? () => onOpenTask(task) : undefined}
                  />
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">
                  {tr.boardEmpty}
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
