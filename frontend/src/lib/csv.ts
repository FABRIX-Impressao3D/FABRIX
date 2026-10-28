// Aspas escapadas e prefixo ' em = + - @: evita fórmula ao abrir na planilha.
const cell = (value: string) => {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

// BOM + ";" para o Excel em pt-BR abrir acentos e colunas certo.
export const toCsv = (header: string[], rows: string[][]): string =>
  `\uFEFF${[header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n")}`;

export const downloadCsv = (content: string, filename: string) => {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
