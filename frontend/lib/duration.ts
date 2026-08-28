export const formatMinutes = (totalMinutes: number): string => {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder}m`;
  if (remainder === 0) return `${hours}h`;
  return `${hours}h ${remainder}m`;
};

export const formatElapsed = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
};

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const isOverdue = (dueDate: string, status?: string): boolean => {
  if (status === "COMPLETED" || status === "CANCELLED") return false;
  return startOfDay(new Date(dueDate)).getTime() < startOfDay(new Date()).getTime();
};

export const formatDueLabel = (dueDate: string): string => {
  const due = startOfDay(new Date(dueDate));
  const today = startOfDay(new Date());
  const diffDays = Math.round((due.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays === -1) return "Overdue by 1 day";
  if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} days`;
  if (diffDays <= 6) return `Due ${due.toLocaleDateString("en-US", { weekday: "long" })}`;
  return `Due ${due.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
};
