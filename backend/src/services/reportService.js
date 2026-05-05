import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { query } from '../config/db.js';

export async function bedsPdfReport(res, { from, to }) {
  const params = [];
  let where = '';
  if (from && to) {
    params.push(from, to);
    where = 'WHERE b.last_updated BETWEEN $1 AND $2';
  }
  const { rows } = await query(
    `SELECT b.bed_number, b.status, b.last_updated, w.name AS ward FROM beds b JOIN wards w ON w.id=b.ward_id ${where} ORDER BY w.name, b.bed_number`,
    params
  );
  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=beds-report.pdf');
  doc.pipe(res);
  doc.fontSize(18).text('Bed Utilization Report');
  rows.forEach((row) => doc.fontSize(10).text(`${row.ward} | ${row.bed_number} | ${row.status} | ${row.last_updated.toISOString()}`));
  doc.end();
}

export async function staffXlsxReport(res) {
  const { rows } = await query('SELECT s.*, u.name AS user_name, w.name AS ward FROM staff s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN wards w ON w.id=s.ward_id ORDER BY ward, shift');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Staff');
  sheet.columns = [
    { header: 'Name', key: 'user_name' },
    { header: 'Role', key: 'role' },
    { header: 'Ward', key: 'ward' },
    { header: 'Shift', key: 'shift' },
    { header: 'Status', key: 'status' }
  ];
  sheet.addRows(rows);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=staff-report.xlsx');
  await workbook.xlsx.write(res);
  res.end();
}
