export function csvEscape(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection for untrusted text cells.
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function csvLine(cells: Array<string | number | null | undefined>): string {
  return cells.map(csvEscape).join(",");
}

export function createCsvStream(
  header: Array<string | number>,
  rows: AsyncIterable<Array<string | number | null | undefined>>,
  filename: string
): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      try {
        controller.enqueue(encoder.encode(`${csvLine(header)}\n`));
        for await (const row of rows) {
          controller.enqueue(encoder.encode(`${csvLine(row)}\n`));
        }
        closed = true;
        controller.close();
      } catch (error) {
        if (!closed) {
          controller.error(error);
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
      "Cache-Control": "no-store",
    },
  });
}
