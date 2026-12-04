const pad2 = (n) => String(n).padStart(2, "0");

export function toIsoDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatTimeShort(timeStr = "") {
  if (!timeStr) return "";
  return String(timeStr).slice(0, 5);
}

export function formatDateId(dateStr, options) {
  if (!dateStr) return "-";
  const d = new Date(`${dateStr}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(
    "id-ID",
    options || {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );
}

export function getMonthGrid(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Monday = 0 ... Sunday = 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cells = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toIsoDate(new Date(year, monthIndex, day)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function toUtcIcsString(dateStr, timeStr) {
  const cleanTime =
    timeStr.length === 5 ? `${timeStr}:00` : String(timeStr).slice(0, 8);
  const dt = new Date(`${dateStr}T${cleanTime}+07:00`);
  return dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value = "") {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildGoogleCalendarUrl({
  title,
  date,
  startTime,
  endTime,
  description = "",
  location = "",
}) {
  if (!date || !startTime || !endTime) return "https://calendar.google.com";
  const dates = `${toUtcIcsString(date, startTime)}/${toUtcIcsString(date, endTime)}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title || "Kelas Catur Dziths Chess",
    dates,
    details: description,
    location: location || "Online",
    ctz: "Asia/Jakarta",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(events, filename = "dziths-jadwal.ics") {
  const list = Array.isArray(events) ? events : [events];
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dziths Chess Academy//Schedule//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Dziths Chess Schedule",
    "X-WR-TIMEZONE:Asia/Jakarta",
  ];

  list.forEach((ev, idx) => {
    if (!ev?.date || !ev?.startTime || !ev?.endTime) return;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid || `dziths-${idx}-${ev.date}-${ev.startTime}`}@dzithschess`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toUtcIcsString(ev.date, ev.startTime)}`,
      `DTEND:${toUtcIcsString(ev.date, ev.endTime)}`,
      `SUMMARY:${escapeIcsText(ev.title || "Sesi Kelas Dziths Chess")}`,
      `LOCATION:${escapeIcsText(ev.location || "Online")}`,
      `DESCRIPTION:${escapeIcsText(ev.description || "")}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
    );
  });

  lines.push("END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n") + "\r\n"], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
