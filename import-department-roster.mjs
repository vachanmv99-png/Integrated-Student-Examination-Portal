
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { parse } from 'csv-parse/sync';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const serviceAccount = JSON.parse(
  readFileSync('./serviceAccountKey.json', 'utf8')
);

const app = getApps().length
  ? getApps()[0]
  : initializeApp({ credential: cert(serviceAccount) });

const db = getFirestore(app);

async function importRoster() {
  const csv = readFileSync(
    './data/cse_department_roster_2026_27.csv',
    'utf8'
  );

  const students = parse(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  const validStudents = students.filter(
    (student) => student.usn?.trim()
  );

  console.log(`CSV records: ${students.length}`);
  console.log(`Records with USN: ${validStudents.length}`);

  for (const student of validStudents) {
    const usn = student.usn.trim();

    await db.collection('departmentStudents').doc(usn).set({
      usn,
      studentName: student.studentName.trim(),
      branch: student.branch.trim(),
      academicYear: student.academicYear.trim(),
      semester: Number(student.semester),
      section: student.section.trim(),
      source: student.source.trim(),
    }, { merge: true });
  }

  console.log(`Imported ${validStudents.length} roster records.`);
}

importRoster().catch((error) => {
  console.error('Import failed:', error.message);
  process.exitCode = 1;
});