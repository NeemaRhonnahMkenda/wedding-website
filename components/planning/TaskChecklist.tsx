"use client";

import { useMemo, useState } from "react";
import { ASSIGNEES, MILESTONES } from "@/lib/planning/constants";
import { isOverdue, relativeDue } from "@/lib/planning/estimates";
import type { Task } from "@/lib/planning/types";
import { Btn, Card, ConfirmButton, EmptyState, ProgressBar, Segmented } from "./ui";

/** Checklist grouped by timeline milestone, with progress, overdue flags and quick ticking. */
export function TaskChecklist({ tasks, onAdd, onEdit, onDelete, onToggle }: {
  tasks: Task[];
  onAdd: (milestone?: string) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  onToggle: (t: Task) => void;
}) {
  const [who, setWho] = useState<string>("All");
  const [showDone, setShowDone] = useState(false);

  const done = tasks.filter((t) => t.status === "Completed").length;
  const overdue = tasks.filter(isOverdue).length;
  const pct = tasks.length ? (done / tasks.length) * 100 : 0;

  const groups = useMemo(() => {
    const list = tasks.filter(
      (t) => (who === "All" || t.assigned_to === who || t.assigned_to === "Both") && (showDone || t.status !== "Completed")
    );
    const order = [...MILESTONES, ...new Set(list.map((t) => t.category).filter((c) => !MILESTONES.includes(c)))];
    const prio = (p: string) => (p === "High" ? 0 : p === "Medium" ? 1 : 2);
    return order
      .map((m) => ({
        milestone: m,
        all: tasks.filter((t) => t.category === m),
        items: list
          .filter((t) => t.category === m)
          .sort((a, b) =>
            Number(a.status === "Completed") - Number(b.status === "Completed") ||
            Number(isOverdue(b)) - Number(isOverdue(a)) ||
            prio(a.priority) - prio(b.priority) ||
            (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999")
          ),
      }))
      .filter((g) => g.items.length > 0);
  }, [tasks, who, showDone]);

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <h2 className="font-display text-2xl font-semibold">Checklist &amp; milestones</h2>
            <p className="text-xs text-[#3A3F44]/60">
              {done} of {tasks.length} done
              {overdue > 0 && <span className="text-[#B5657A] font-semibold"> · {overdue} overdue</span>}
            </p>
          </div>
          <Btn onClick={() => onAdd()}>+ Add task</Btn>
        </div>
        <ProgressBar value={pct} className="h-2 mt-4" />
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <Segmented
            ariaLabel="Assigned to"
            value={who}
            onChange={setWho}
            options={["All", ...ASSIGNEES].map((a) => ({ value: a, label: a }))}
          />
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="w-4 h-4 accent-[#A8B39B]" />
            Show completed
          </label>
        </div>
      </Card>

      {tasks.length === 0 && <Card><EmptyState title="No tasks yet">Add your milestones to stay on track.</EmptyState></Card>}
      {tasks.length > 0 && groups.length === 0 && (
        <Card><EmptyState title="All caught up">Nothing left here. Tick &ldquo;Show completed&rdquo; to see finished tasks.</EmptyState></Card>
      )}

      {groups.map(({ milestone, all, items }) => {
        const doneHere = all.filter((t) => t.status === "Completed").length;
        return (
          <Card key={milestone} className="overflow-hidden">
            <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#FDFBF7] border-b border-[#E5D3B3]/60">
              <div className="flex items-baseline gap-3">
                <h3 className="font-display text-lg font-semibold">{milestone}</h3>
                <span className="text-xs text-[#3A3F44]/50">{doneHere}/{all.length}</span>
              </div>
              <button onClick={() => onAdd(milestone)} className="text-xs text-[#A8B39B] hover:text-[#3A3F44] font-semibold">+ Add</button>
            </header>
            <ul className="divide-y divide-[#E5D3B3]/30">
              {items.map((t) => {
                const completed = t.status === "Completed";
                const late = isOverdue(t);
                return (
                  <li key={t.id} className={`flex items-start gap-3 px-4 sm:px-5 py-3 ${late ? "bg-[#B5657A]/5" : ""}`}>
                    <input
                      type="checkbox"
                      checked={completed}
                      onChange={() => onToggle(t)}
                      aria-label={`Mark ${t.task_name} ${completed ? "not done" : "done"}`}
                      className="w-5 h-5 mt-0.5 accent-[#A8B39B] cursor-pointer shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <button onClick={() => onEdit(t)} className={`text-sm font-semibold text-left ${completed ? "line-through text-[#3A3F44]/40" : ""}`}>
                        {t.task_name}
                      </button>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[#3A3F44]/60">
                        <span>{t.assigned_to}</span>
                        {t.status === "In Progress" && <span className="text-[#9C86C2] font-semibold">In progress</span>}
                        {t.priority === "High" && <span className="text-[#B5657A] font-bold">High priority</span>}
                        {t.due_date && (
                          <span className={late ? "text-[#B5657A] font-semibold" : ""}>
                            Due {t.due_date} ({relativeDue(t.due_date)})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button onClick={() => onEdit(t)} className="text-xs font-medium px-2.5 py-1 rounded-md text-[#A8B39B] bg-[#A8B39B]/10 hover:text-[#3A3F44]">Edit</button>
                      <ConfirmButton onConfirm={() => onDelete(t)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
