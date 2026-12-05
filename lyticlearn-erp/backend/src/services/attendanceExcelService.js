const ExcelJS = require('exceljs');

const NAVY_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF003566' } };
const SUBHEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F1FA' } };
const TOTALS_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
const ALERT_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } };
const WARN_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } };
const STRIPE_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFD6DEE8' } },
  left: { style: 'thin', color: { argb: 'FFD6DEE8' } },
  bottom: { style: 'thin', color: { argb: 'FFD6DEE8' } },
  right: { style: 'thin', color: { argb: 'FFD6DEE8' } },
};

function toExcelPct(percentNumber) {
  if (percentNumber === null || percentNumber === undefined || Number.isNaN(Number(percentNumber))) {
    return null;
  }
  return Number(percentNumber) / 100;
}

function addStyledSheet(workbook, { title, subtitle, sheetName, columns, rows, percentColKeys = [], statusColKey = null, totalsRow = null, extraBanner = null }) {
  // Excel sheet names must be <= 31 characters and omit : \ / ? * [ ]
  const safeName = String(sheetName).replace(/[:\\/?*\[\]]/g, '').slice(0, 31);
  const ws = workbook.addWorksheet(safeName, {
    properties: { defaultRowHeight: 20 },
  });

  const colCount = columns.length;
  const lastColLetter = ws.getColumn(colCount).letter;

  // Row 1: Title Banner
  ws.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = ws.getCell('A1');
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = NAVY_FILL;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 28;

  // Row 2: Subtitle / Filter Summary
  ws.mergeCells(`A2:${lastColLetter}2`);
  const subCell = ws.getCell('A2');
  subCell.value = subtitle;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E3A5F' } };
  subCell.fill = SUBHEADER_FILL;
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 20;

  let headerRowIdx = 4;
  if (extraBanner) {
    ws.mergeCells(`A3:${lastColLetter}3`);
    const noteCell = ws.getCell('A3');
    noteCell.value = extraBanner;
    noteCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF9A3412' } };
    noteCell.fill = WARN_FILL;
    noteCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
    ws.getRow(3).height = 28;
    headerRowIdx = 5;
  }

  // Assign column keys & widths
  ws.columns = columns.map((c) => ({
    key: c.key,
    width: c.width || Math.max(14, String(c.header).length + 5),
  }));

  // Header Row
  const headerRow = ws.getRow(headerRowIdx);
  columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = NAVY_FILL;
    cell.alignment = { vertical: 'middle', horizontal: col.align || 'left', wrapText: true };
    cell.border = THIN_BORDER;
  });
  headerRow.height = 26;

  // Data Rows
  const percentSet = new Set(percentColKeys);
  rows.forEach((data, rIdx) => {
    const row = ws.getRow(headerRowIdx + 1 + rIdx);
    const isEven = rIdx % 2 === 1;
    const statusVal = statusColKey ? String(data[statusColKey] || '') : '';
    const isAlert = statusVal === 'Attendance Shortage' || statusVal === 'ABSENT';

    columns.forEach((col, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      const rawVal = data[col.key];
      cell.value = rawVal === undefined ? null : rawVal;
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: isAlert && col.key === statusColKey,
        color: isAlert && col.key === statusColKey ? { argb: 'FFB91C1C' } : { argb: 'FF0F172A' },
      };
      if (isAlert) {
        cell.fill = ALERT_FILL;
      } else if (isEven) {
        cell.fill = STRIPE_FILL;
      }
      if (percentSet.has(col.key) && rawVal !== null && rawVal !== undefined) {
        cell.numFmt = '0.00%';
      } else if (col.numFmt) {
        cell.numFmt = col.numFmt;
      }
      cell.alignment = { vertical: 'middle', horizontal: col.align || 'left' };
      cell.border = THIN_BORDER;
    });
    row.height = 20;
  });

  // Optional Summary Totals Row
  if (totalsRow) {
    const tRow = ws.getRow(headerRowIdx + 1 + rows.length);
    columns.forEach((col, cIdx) => {
      const cell = tRow.getCell(cIdx + 1);
      const val = totalsRow[col.key];
      cell.value = val === undefined ? null : val;
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF003566' } };
      cell.fill = TOTALS_FILL;
      if (percentSet.has(col.key) && val !== null && val !== undefined) {
        cell.numFmt = '0.00%';
      }
      cell.alignment = { vertical: 'middle', horizontal: col.align || 'left' };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF003566' } },
        bottom: { style: 'double', color: { argb: 'FF003566' } },
        left: THIN_BORDER.left,
        right: THIN_BORDER.right,
      };
    });
    tRow.height = 22;
  }

  // Freeze header & apply Excel AutoFilter
  ws.views = [{ state: 'frozen', ySplit: headerRowIdx }];
  if (rows.length > 0) {
    ws.autoFilter = {
      from: { row: headerRowIdx, column: 1 },
      to: { row: headerRowIdx + rows.length, column: colCount },
    };
  }

  // Auto-adjust widths cleanly within reasonable bounds
  columns.forEach((col, idx) => {
    let maxLen = String(col.header).length;
    for (const r of rows.slice(0, 250)) {
      const val = r[col.key];
      if (val !== null && val !== undefined) {
        maxLen = Math.max(maxLen, String(val).length);
      }
    }
    ws.getColumn(idx + 1).width = Math.min(48, Math.max(col.width || 12, maxLen + 4));
  });

  return ws;
}

function buildFilterSubtitle(analytics) {
  const f = analytics.filters;
  const parts = [
    `Period: ${f.startDate} to ${f.endDate}`,
    `Threshold: ${f.thresholdPercentage || f.threshold}%`,
    `Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
  ];
  return `Sri Krishna College of Technology (SKCT) • ${parts.join('  |  ')}`;
}

function appendSheet1OverallSummary(wb, analytics, subtitle) {
  const rows = analytics.overallStudentSummary.map((s) => ({
    registerNumber: s.registerNumber,
    studentName: s.studentName,
    sectionName: s.sectionName,
    totalConductedSessions: s.totalConductedSessions,
    totalAttendedSessions: s.totalAttendedSessions,
    totalAbsences: s.totalAbsences,
    overallAttendancePercentage: toExcelPct(s.overallAttendancePercentage),
    eligibilityStatus: s.eligibilityStatus,
  }));

  const totalCond = rows.reduce((a, b) => a + b.totalConductedSessions, 0);
  const totalAtt = rows.reduce((a, b) => a + b.totalAttendedSessions, 0);
  const totalAbs = rows.reduce((a, b) => a + b.totalAbsences, 0);

  addStyledSheet(wb, {
    sheetName: 'Overall Semester Summary',
    title: 'Sheet 1 — Overall Semester Student Attendance Summary',
    subtitle,
    columns: [
      { header: 'Register Number', key: 'registerNumber', width: 18 },
      { header: 'Student Name', key: 'studentName', width: 28 },
      { header: 'Section', key: 'sectionName', width: 14 },
      { header: 'Total Conducted Sessions', key: 'totalConductedSessions', width: 22, align: 'right', numFmt: '#,##0' },
      { header: 'Total Attended Sessions', key: 'totalAttendedSessions', width: 22, align: 'right', numFmt: '#,##0' },
      { header: 'Total Absences', key: 'totalAbsences', width: 16, align: 'right', numFmt: '#,##0' },
      { header: 'Overall Attendance Percentage', key: 'overallAttendancePercentage', width: 26, align: 'right' },
      { header: 'Eligibility Status', key: 'eligibilityStatus', width: 22 },
    ],
    rows,
    percentColKeys: ['overallAttendancePercentage'],
    statusColKey: 'eligibilityStatus',
    totalsRow: {
      registerNumber: `TOTAL (${rows.length} Students)`,
      studentName: '',
      sectionName: '',
      totalConductedSessions: totalCond,
      totalAttendedSessions: totalAtt,
      totalAbsences: totalAbs,
      overallAttendancePercentage: totalCond > 0 ? totalAtt / totalCond : null,
      eligibilityStatus: `${analytics.kpis.studentsBelowThresholdCount} Below ${analytics.kpis.thresholdPercentage}%`,
    },
  });
}

function appendSheet2SubjectWise(wb, analytics, subtitle) {
  const rows = analytics.subjectWiseAttendance.map((r) => ({
    registerNumber: r.registerNumber,
    studentName: r.studentName,
    subjectName: r.subjectName,
    subjectCode: r.subjectCode,
    conductedSessions: r.conductedSessions,
    attendedSessions: r.attendedSessions,
    absentSessions: r.absentSessions,
    attendancePercentage: toExcelPct(r.attendancePercentage),
    eligibilityStatus: r.eligibilityStatus,
  }));

  const totalCond = rows.reduce((a, b) => a + b.conductedSessions, 0);
  const totalAtt = rows.reduce((a, b) => a + b.attendedSessions, 0);
  const totalAbs = rows.reduce((a, b) => a + b.absentSessions, 0);

  addStyledSheet(wb, {
    sheetName: 'Subject-wise Attendance',
    title: 'Sheet 2 — Student Subject-wise Attendance Breakdown',
    subtitle,
    columns: [
      { header: 'Register Number', key: 'registerNumber', width: 18 },
      { header: 'Student Name', key: 'studentName', width: 28 },
      { header: 'Subject Name', key: 'subjectName', width: 34 },
      { header: 'Subject Code', key: 'subjectCode', width: 14 },
      { header: 'Total Conducted Sessions', key: 'conductedSessions', width: 22, align: 'right', numFmt: '#,##0' },
      { header: 'Attended Sessions', key: 'attendedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Absent Sessions', key: 'absentSessions', width: 16, align: 'right', numFmt: '#,##0' },
      { header: 'Attendance Percentage', key: 'attendancePercentage', width: 22, align: 'right' },
      { header: 'Eligibility Status', key: 'eligibilityStatus', width: 22 },
    ],
    rows,
    percentColKeys: ['attendancePercentage'],
    statusColKey: 'eligibilityStatus',
    totalsRow: {
      registerNumber: `TOTAL (${rows.length} Rows)`,
      studentName: '',
      subjectName: '',
      subjectCode: '',
      conductedSessions: totalCond,
      attendedSessions: totalAtt,
      absentSessions: totalAbs,
      attendancePercentage: totalCond > 0 ? totalAtt / totalCond : null,
      eligibilityStatus: '',
    },
  });
}

function appendSheet3SubjectSummary(wb, analytics, subtitle) {
  const rows = analytics.subjectSummary.map((s) => ({
    subjectName: s.subjectName,
    subjectCode: s.subjectCode,
    sectionName: s.sectionName,
    conductedSessions: s.conductedSessions,
    totalStudents: s.totalStudents,
    totalPresentRecords: s.totalPresentRecords,
    totalAbsentRecords: s.totalAbsentRecords,
    classAveragePercentage: toExcelPct(s.classAveragePercentage),
  }));

  const totalCond = rows.reduce((a, b) => a + b.conductedSessions, 0);
  const totalPres = rows.reduce((a, b) => a + b.totalPresentRecords, 0);
  const totalAbs = rows.reduce((a, b) => a + b.totalAbsentRecords, 0);

  addStyledSheet(wb, {
    sheetName: 'Subject Summary',
    title: 'Sheet 3 — Section & Subject-wise Conducted Session Summary',
    subtitle,
    columns: [
      { header: 'Subject Name', key: 'subjectName', width: 36 },
      { header: 'Subject Code', key: 'subjectCode', width: 14 },
      { header: 'Section', key: 'sectionName', width: 14 },
      { header: 'Total Conducted Sessions', key: 'conductedSessions', width: 22, align: 'right', numFmt: '#,##0' },
      { header: 'Total Students', key: 'totalStudents', width: 16, align: 'right', numFmt: '#,##0' },
      { header: 'Total Present Records', key: 'totalPresentRecords', width: 20, align: 'right', numFmt: '#,##0' },
      { header: 'Total Absent Records', key: 'totalAbsentRecords', width: 20, align: 'right', numFmt: '#,##0' },
      { header: 'Class Average Attendance Percentage', key: 'classAveragePercentage', width: 30, align: 'right' },
    ],
    rows,
    percentColKeys: ['classAveragePercentage'],
    totalsRow: {
      subjectName: `TOTAL (${rows.length} Subject Allocations)`,
      subjectCode: '',
      sectionName: '',
      conductedSessions: totalCond,
      totalStudents: analytics.kpis.totalStudents,
      totalPresentRecords: totalPres,
      totalAbsentRecords: totalAbs,
      classAveragePercentage: totalPres + totalAbs > 0 ? totalPres / (totalPres + totalAbs) : null,
    },
  });
}

function appendSheet4Defaulters(wb, analytics, subtitle) {
  const thresholdLabel = analytics.kpis.thresholdPercentage || 75;
  const rows = analytics.defaulters.map((d) => ({
    registerNumber: d.registerNumber,
    studentName: d.studentName,
    sectionName: d.sectionName,
    subjectName: d.subjectName,
    totalConductedSessions: d.totalConductedSessions,
    attendedSessions: d.attendedSessions,
    absentSessions: d.absentSessions,
    attendancePercentage: toExcelPct(d.attendancePercentage),
    shortagePercentage: toExcelPct(d.shortagePercentage),
    requiredAdditionalClasses: d.requiredAdditionalClasses,
  }));

  addStyledSheet(wb, {
    sheetName: 'Attendance Defaulters',
    title: `Sheet 4 — Attendance Defaulters (Below ${thresholdLabel}%)`,
    subtitle,
    columns: [
      { header: 'Register Number', key: 'registerNumber', width: 18 },
      { header: 'Student Name', key: 'studentName', width: 28 },
      { header: 'Section', key: 'sectionName', width: 14 },
      { header: 'Subject', key: 'subjectName', width: 34 },
      { header: 'Total Conducted Sessions', key: 'totalConductedSessions', width: 22, align: 'right', numFmt: '#,##0' },
      { header: 'Attended Sessions', key: 'attendedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Absent Sessions', key: 'absentSessions', width: 16, align: 'right', numFmt: '#,##0' },
      { header: 'Attendance Percentage', key: 'attendancePercentage', width: 22, align: 'right' },
      { header: 'Shortage Percentage', key: 'shortagePercentage', width: 20, align: 'right' },
      { header: `Additional Classes Required to Reach ${thresholdLabel}%`, key: 'requiredAdditionalClasses', width: 34, align: 'right', numFmt: '#,##0' },
    ],
    rows,
    percentColKeys: ['attendancePercentage', 'shortagePercentage'],
  });
}

function appendSheet5DailyDetails(wb, analytics, subtitle, options = {}) {
  const sourceRows = options.absenteesOnly ? analytics.absenteeDetails : analytics.dailyAttendanceDetails;
  const rows = sourceRows.map((d) => ({
    date: d.date,
    weekday: d.weekday,
    workingDayCount: d.workingDayCount,
    dayOrder: d.dayOrder,
    sectionName: d.sectionName,
    periodNumber: d.periodNumber,
    timeDisplay: d.timeDisplay,
    subjectName: `${d.subjectName} (${d.subjectCode})`,
    facultyDisplay: d.facultyDisplay,
    registerNumber: d.registerNumber,
    studentName: d.studentName,
    attendanceStatus: d.attendanceStatus,
  }));

  addStyledSheet(wb, {
    sheetName: options.sheetName || 'Daily Attendance Details',
    title: options.title || 'Sheet 5 — Daily Period-Wise Attendance Details',
    subtitle,
    columns: [
      { header: 'Date', key: 'date', width: 13 },
      { header: 'Weekday', key: 'weekday', width: 10 },
      { header: 'Working Day Count', key: 'workingDayCount', width: 18 },
      { header: 'Day Order', key: 'dayOrder', width: 12 },
      { header: 'Section', key: 'sectionName', width: 14 },
      { header: 'Period', key: 'periodNumber', width: 10, align: 'center', numFmt: '0' },
      { header: 'Time', key: 'timeDisplay', width: 18 },
      { header: 'Subject', key: 'subjectName', width: 34 },
      { header: 'Faculty', key: 'facultyDisplay', width: 30 },
      { header: 'Register Number', key: 'registerNumber', width: 18 },
      { header: 'Student Name', key: 'studentName', width: 28 },
      { header: 'Attendance Status', key: 'attendanceStatus', width: 18 },
    ],
    rows,
    statusColKey: 'attendanceStatus',
  });
}

function appendSheet6CalendarSummary(wb, analytics, subtitle) {
  const rows = analytics.calendarSummaryRows;
  const totalSched = rows.reduce((a, b) => a + b.scheduledSessions, 0);
  const totalCond = rows.reduce((a, b) => a + b.conductedSessions, 0);
  const totalCanc = rows.reduce((a, b) => a + b.cancelledSessions, 0);
  const totalUnm = rows.reduce((a, b) => a + b.unmarkedSessions, 0);

  const discrepancyNote = analytics.sourceDiscrepancies
    ?.map((d) => `SOURCE VERIFICATION FLAG [${d.section} • ${d.dayLabel} P${d.periods} ${d.course}]: Timetable grid lists ${d.timetableGridFaculty}; faculty table lists ${d.facultyTableList}. Grid assignment preserved.`)
    .join(' | ');

  addStyledSheet(wb, {
    sheetName: 'Academic Calendar & Session',
    title: 'Sheet 6 — Academic Calendar & Scheduled vs Conducted Session Summary',
    subtitle,
    extraBanner: discrepancyNote || null,
    columns: [
      { header: 'Date', key: 'date', width: 13 },
      { header: 'Weekday', key: 'weekday', width: 10 },
      { header: 'Working Day Count', key: 'workingDayCount', width: 18 },
      { header: 'Day Order', key: 'dayOrder', width: 12 },
      { header: 'Calendar Activity', key: 'calendarActivity', width: 32 },
      { header: 'Section', key: 'sectionName', width: 14 },
      { header: 'Scheduled Sessions', key: 'scheduledSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Conducted Sessions', key: 'conductedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Cancelled Sessions', key: 'cancelledSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Unmarked Sessions', key: 'unmarkedSessions', width: 18, align: 'right', numFmt: '#,##0' },
    ],
    rows,
    totalsRow: {
      date: `TOTAL (${rows.length} Calendar-Section Rows)`,
      weekday: '',
      workingDayCount: '',
      dayOrder: '',
      calendarActivity: '',
      sectionName: '',
      scheduledSessions: totalSched,
      conductedSessions: totalCond,
      cancelledSessions: totalCanc,
      unmarkedSessions: totalUnm,
    },
  });
}

function appendConsolidatedSectionsSheet(wb, analytics, subtitle) {
  const rows = analytics.sectionComparison.map((s) => ({
    className: s.className,
    sectionName: s.sectionName,
    totalStudents: s.totalStudents,
    scheduledSessions: s.scheduledSessions,
    conductedSessions: s.conductedSessions,
    cancelledSessions: s.cancelledSessions,
    unmarkedSessions: s.unmarkedSessions,
    totalPresentRecords: s.totalPresentRecords,
    totalAbsentRecords: s.totalAbsentRecords,
    overallAttendancePercentage: toExcelPct(s.overallAttendancePercentage),
    studentsBelowThreshold: s.studentsBelowThreshold,
  }));

  const totStud = rows.reduce((a, b) => a + b.totalStudents, 0);
  const totSched = rows.reduce((a, b) => a + b.scheduledSessions, 0);
  const totCond = rows.reduce((a, b) => a + b.conductedSessions, 0);
  const totCanc = rows.reduce((a, b) => a + b.cancelledSessions, 0);
  const totUnm = rows.reduce((a, b) => a + b.unmarkedSessions, 0);
  const totPres = rows.reduce((a, b) => a + b.totalPresentRecords, 0);
  const totAbs = rows.reduce((a, b) => a + b.totalAbsentRecords, 0);
  const totDef = rows.reduce((a, b) => a + b.studentsBelowThreshold, 0);

  addStyledSheet(wb, {
    sheetName: 'Consolidated Section Report',
    title: 'Consolidated Section Attendance Report (III IT E, F & G)',
    subtitle,
    columns: [
      { header: 'Class', key: 'className', width: 16 },
      { header: 'Section', key: 'sectionName', width: 14 },
      { header: 'Total Students', key: 'totalStudents', width: 16, align: 'right', numFmt: '#,##0' },
      { header: 'Scheduled Sessions', key: 'scheduledSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Conducted Sessions', key: 'conductedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Cancelled Sessions', key: 'cancelledSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Unmarked Sessions', key: 'unmarkedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Present Records', key: 'totalPresentRecords', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Absent Records', key: 'totalAbsentRecords', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Overall Attendance Percentage', key: 'overallAttendancePercentage', width: 26, align: 'right' },
      { header: `Students Below ${analytics.kpis.thresholdPercentage}%`, key: 'studentsBelowThreshold', width: 20, align: 'right', numFmt: '#,##0' },
    ],
    rows,
    percentColKeys: ['overallAttendancePercentage'],
    totalsRow: {
      className: 'CONSOLIDATED TOTAL',
      sectionName: `${rows.length} Sections`,
      totalStudents: totStud,
      scheduledSessions: totSched,
      conductedSessions: totCond,
      cancelledSessions: totCanc,
      unmarkedSessions: totUnm,
      totalPresentRecords: totPres,
      totalAbsentRecords: totAbs,
      overallAttendancePercentage: totPres + totAbs > 0 ? totPres / (totPres + totAbs) : null,
      studentsBelowThreshold: totDef,
    },
  });
}

function appendFacultyWiseSheet(wb, analytics, subtitle) {
  const rows = analytics.facultySummary.map((f) => ({
    employeeNumber: f.employeeNumber,
    facultyName: f.facultyName,
    sectionsHandled: f.sectionsHandled,
    subjectsHandled: f.subjectsHandled,
    scheduledSessions: f.scheduledSessions,
    conductedSessions: f.conductedSessions,
    cancelledSessions: f.cancelledSessions,
    unmarkedSessions: f.unmarkedSessions,
    totalPresentRecords: f.totalPresentRecords,
    totalAbsentRecords: f.totalAbsentRecords,
    attendancePercentage: toExcelPct(f.attendancePercentage),
  }));

  const totSched = rows.reduce((a, b) => a + b.scheduledSessions, 0);
  const totCond = rows.reduce((a, b) => a + b.conductedSessions, 0);
  const totCanc = rows.reduce((a, b) => a + b.cancelledSessions, 0);
  const totUnm = rows.reduce((a, b) => a + b.unmarkedSessions, 0);
  const totPres = rows.reduce((a, b) => a + b.totalPresentRecords, 0);
  const totAbs = rows.reduce((a, b) => a + b.totalAbsentRecords, 0);

  addStyledSheet(wb, {
    sheetName: 'Faculty-wise Attendance',
    title: 'Faculty-wise Scheduled vs Conducted Attendance Report',
    subtitle,
    columns: [
      { header: 'Employee No', key: 'employeeNumber', width: 16 },
      { header: 'Faculty Name', key: 'facultyName', width: 28 },
      { header: 'Sections Handled', key: 'sectionsHandled', width: 24 },
      { header: 'Subjects Handled', key: 'subjectsHandled', width: 28 },
      { header: 'Scheduled Sessions', key: 'scheduledSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Conducted Sessions', key: 'conductedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Cancelled Sessions', key: 'cancelledSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Unmarked Sessions', key: 'unmarkedSessions', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Present Records', key: 'totalPresentRecords', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Absent Records', key: 'totalAbsentRecords', width: 18, align: 'right', numFmt: '#,##0' },
      { header: 'Student Attendance Rate', key: 'attendancePercentage', width: 22, align: 'right' },
    ],
    rows,
    percentColKeys: ['attendancePercentage'],
    totalsRow: {
      employeeNumber: `TOTAL (${rows.length})`,
      facultyName: '',
      sectionsHandled: '',
      subjectsHandled: '',
      scheduledSessions: totSched,
      conductedSessions: totCond,
      cancelledSessions: totCanc,
      unmarkedSessions: totUnm,
      totalPresentRecords: totPres,
      totalAbsentRecords: totAbs,
      attendancePercentage: totPres + totAbs > 0 ? totPres / (totPres + totAbs) : null,
    },
  });
}

/**
 * Generates an ExcelJS Workbook buffer for the requested reportType.
 * Supported reportType values:
 *  - complete (Complete Semester 6-Sheet Workbook)
 *  - daily_absentee
 *  - weekly_absentee
 *  - monthly_absentee
 *  - custom_absentee
 *  - subject_wise
 *  - student_history
 *  - defaulters
 *  - consolidated_sections
 *  - faculty_wise
 */
async function buildAttendanceExcelWorkbook(analytics, reportType = 'complete') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SKCT ClassTrack Analytics Engine';
  wb.created = new Date();
  const subtitle = buildFilterSubtitle(analytics);
  const type = String(reportType || 'complete').toLowerCase();

  switch (type) {
    case 'daily_absentee':
    case 'weekly_absentee':
    case 'monthly_absentee':
    case 'custom_absentee': {
      const titleMap = {
        daily_absentee: 'Daily Absentee Report',
        weekly_absentee: 'Weekly Absentee Report',
        monthly_absentee: 'Monthly Absentee Report',
        custom_absentee: 'Custom Date Range Absentee Report',
      };
      appendSheet5DailyDetails(wb, analytics, subtitle, {
        sheetName: titleMap[type],
        title: `${titleMap[type]} — Absent Student Records`,
        absenteesOnly: true,
      });
      break;
    }

    case 'subject_wise':
      appendSheet3SubjectSummary(wb, analytics, subtitle);
      appendSheet2SubjectWise(wb, analytics, subtitle);
      break;

    case 'student_history':
      appendSheet1OverallSummary(wb, analytics, subtitle);
      appendSheet2SubjectWise(wb, analytics, subtitle);
      appendSheet5DailyDetails(wb, analytics, subtitle, {
        sheetName: 'Student Attendance History',
        title: 'Student-wise Attendance History Log',
      });
      break;

    case 'defaulters':
      appendSheet4Defaulters(wb, analytics, subtitle);
      break;

    case 'consolidated_sections':
      appendConsolidatedSectionsSheet(wb, analytics, subtitle);
      appendSheet1OverallSummary(wb, analytics, subtitle);
      break;

    case 'faculty_wise':
      appendFacultyWiseSheet(wb, analytics, subtitle);
      break;

    case 'complete':
    default:
      appendSheet1OverallSummary(wb, analytics, subtitle);
      appendSheet2SubjectWise(wb, analytics, subtitle);
      appendSheet3SubjectSummary(wb, analytics, subtitle);
      appendSheet4Defaulters(wb, analytics, subtitle);
      appendSheet5DailyDetails(wb, analytics, subtitle);
      appendSheet6CalendarSummary(wb, analytics, subtitle);
      break;
  }

  const buffer = await wb.xlsx.writeBuffer();
  return {
    buffer,
    filename: `SKCT_Attendance_${type}_${analytics.filters.startDate}_to_${analytics.filters.endDate}.xlsx`,
  };
}

module.exports = {
  buildAttendanceExcelWorkbook,
};
