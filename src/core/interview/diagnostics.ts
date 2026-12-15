/** Pass identifiers and counters only. Interview and provider content stays out of logs. */
export function interviewLog(event: string, fields: Record<string, string | number | boolean | null | undefined> = {}) {
  if (process.env.NODE_ENV === "development") console.info(event, JSON.stringify(fields));
}
