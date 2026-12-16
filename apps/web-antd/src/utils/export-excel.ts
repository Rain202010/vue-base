interface ExcelColumn<T> {
  field: keyof T | string;
  title: string;
  formatter?: (row: T) => unknown;
}

function escapeXml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function exportRowsToExcel<T>(
  fileName: string,
  columns: ExcelColumn<T>[],
  rows: T[],
) {
  const getValue = (row: T, column: ExcelColumn<T>) =>
    column.formatter
      ? column.formatter(row)
      : (row as Record<string, unknown>)[String(column.field)];
  const columnDefinitions = columns
    .map((column) => {
      let contentLength = column.title.length;
      for (const row of rows) {
        contentLength = Math.max(
          contentLength,
          String(getValue(row, column) ?? '').length,
        );
      }
      const width = Math.min(Math.max(contentLength * 8 + 20, 72), 280);
      return `<Column ss:AutoFitWidth="1" ss:Width="${width}"/>`;
    })
    .join('');
  const header = columns
    .map(
      ({ title }) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(title)}</Data></Cell>`,
    )
    .join('');
  const body = rows
    .map((row) => {
      const cells = columns
        .map((column) => {
          const value = getValue(row, column);
          return `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');
  const workbook = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default"><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="Header">
   <Font ss:Bold="1"/>
   <Interior ss:Color="#D9EAF7" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="数据">
  <Table>${columnDefinitions}<Row>${header}</Row>${body}</Table>
 </Worksheet>
</Workbook>`;
  const blob = new Blob([workbook], {
    type: 'application/vnd.ms-excel;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = fileName.endsWith('.xls') ? fileName : `${fileName}.xls`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
