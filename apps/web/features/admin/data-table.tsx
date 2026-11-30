type Row = { label: string; value: number | string };
// Accessible fallback: every chart can also be read as a table.
export function DataTable({ rows, head }: { rows: Row[]; head: [string, string] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted-foreground">View as table</summary>
      <table className="mt-2 w-full text-left"><thead><tr><th className="py-1 font-medium">{head[0]}</th><th className="py-1 text-right font-medium">{head[1]}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.label} className="border-t border-border"><td className="py-1">{r.label}</td><td className="py-1 text-right">{r.value}</td></tr>)}</tbody></table>
    </details>
  );
}

