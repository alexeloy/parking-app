export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calcDuration(entryIso: string, exitIso?: string): string {
  const entry = new Date(entryIso).getTime();
  const exit = exitIso ? new Date(exitIso).getTime() : Date.now();
  const diffMs = exit - entry;

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}min`;
  }
  if (minutes > 0) {
    return `${minutes}min ${seconds}s`;
  }
  return `${seconds}s`;
}

export function calcDurationMs(entryIso: string, exitIso?: string): number {
  const entry = new Date(entryIso).getTime();
  const exit = exitIso ? new Date(exitIso).getTime() : Date.now();
  return exit - entry;
}
