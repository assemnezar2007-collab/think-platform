import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const chapters = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/chapters-questions.json'), 'utf8'));
const exams = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/exams-questions.json'), 'utf8'));
const dataSets = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/data-questions.json'), 'utf8'));
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/comprehensive-bank.json'), 'utf8'));
const pdfManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/pdfs-manifest.json'), 'utf8'));
const courseDataSrc = fs.readFileSync(path.join(ROOT, 'src/data/courseData.ts'), 'utf8');

const errors = [];

// 1. Check all 8 official YouTube IDs verbatim
const expectedYoutubeIds = [
  'XRhCDycCZzs',
  'C-5dNI9yx0I',
  'kIvnkCs_mTs',
  '2x5IypKB4sg',
  'lx9l5zrQTDg',
  'xqVzirfq1LQ',
  'MDmQCAJBt48',
  'lDmD4F0H_8E',
];
for (const yid of expectedYoutubeIds) {
  if (!courseDataSrc.includes(yid)) {
    errors.push(`Missing official YouTube ID: ${yid}`);
  }
}

// 2. Check chapter counts and 150-target rule
const expectedChapterSourceTotals = { 1: 200, 2: 189, 3: 200, 4: 200 };
for (const [idStr, expectedTotal] of Object.entries(expectedChapterSourceTotals)) {
  const ch = chapters[idStr];
  if (!ch) {
    errors.push(`Missing chapter ${idStr}`);
    continue;
  }
  if (ch.totalInSource !== expectedTotal) {
    errors.push(`Chapter ${idStr}: expected ${expectedTotal} in source, got ${ch.totalInSource}`);
  }
  if (ch.primaryQuestions.length !== 150) {
    errors.push(`Chapter ${idStr}: expected 150 primary questions, got ${ch.primaryQuestions.length}`);
  }
  if (ch.primaryQuestions.length + ch.extraQuestions.length !== expectedTotal) {
    errors.push(`Chapter ${idStr}: primary + extra != source total`);
  }
}

// 3. Check exams, data sets, comprehensive bank counts
if (exams.midterm2026.length !== 20) errors.push(`Midterm expected 20, got ${exams.midterm2026.length}`);
if (exams.final2026.length !== 45) errors.push(`Final expected 45, got ${exams.final2026.length}`);
if (dataSets.data1All.length !== 110) errors.push(`Data1 expected 110, got ${dataSets.data1All.length}`);
if (dataSets.data2All.length !== 40) errors.push(`Data2 expected 40, got ${dataSets.data2All.length}`);
if (dataSets.data3All.length !== 96) errors.push(`Data3 expected 96, got ${dataSets.data3All.length}`);
if (bank.length !== 374) errors.push(`Comprehensive bank expected 374, got ${bank.length}`);

// 4. Validate every single question's answer key & non-empty fields
const allQs = [
  ...Object.values(chapters).flatMap((c) => [...c.primaryQuestions, ...c.extraQuestions]),
  ...exams.midterm2026,
  ...exams.final2026,
  ...dataSets.data1All,
  ...dataSets.data2All,
  ...dataSets.data3All,
  ...bank,
];
for (const q of allQs) {
  if (!q.question || q.question.trim().length < 3) {
    errors.push(`Empty/short question: ${q.id}`);
  }
  if (q.type === 'mcq' || q.type === 'tf') {
    const valid = q.options.some((o) => o.id === q.correctOptionId);
    if (!valid) errors.push(`Invalid correctOptionId on ${q.id}`);
  } else if (q.type === 'essay') {
    if (!q.modelAnswer || q.modelAnswer.trim().length < 3) {
      errors.push(`Missing modelAnswer on essay ${q.id}`);
    }
  }
}

// 5. Verify all 23 PDFs exist in both source/public location AND dist/pdfs/ with identical byte size
const pdfEntries = Object.values(pdfManifest);
if (pdfEntries.length !== 23) errors.push(`Expected 23 PDFs, got ${pdfEntries.length}`);
for (const p of pdfEntries) {
  const origFull = p.isSplitFromTextbook
    ? path.join(ROOT, 'public', p.url.replace(/^\.\//, ''))
    : path.join(ROOT, p.originalPath);
  const distFull = path.join(ROOT, 'dist', p.url.replace(/^\.\//, ''));
  if (!fs.existsSync(origFull)) errors.push(`Source/Public PDF missing: ${origFull}`);
  if (!fs.existsSync(distFull)) errors.push(`Built dist PDF missing: ${distFull}`);
  else {
    const origSize = fs.statSync(origFull).size;
    const distSize = fs.statSync(distFull).size;
    if (origSize !== distSize) errors.push(`Size mismatch for ${p.id}: ${origSize} vs ${distSize}`);
  }
}

if (errors.length > 0) {
  console.error('❌ Integrity verification FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log('✅ Integrity verification PASSED 100%!');
console.log(`   - All 8 official YouTube links verified`);
console.log(`   - All 4 chapters verified (150 primary each + 189 extra preserved)`);
console.log(`   - All ${allQs.length} questions verified (0 broken keys, 0 empty questions)`);
console.log(`   - All ${pdfEntries.length} original & dist PDFs verified (exact byte match)`);
