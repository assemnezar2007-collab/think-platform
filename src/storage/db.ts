import Dexie, { type EntityTable } from 'dexie';
import type {
  ActivityLogRecord,
  ExamAttemptRecord,
  PdfProgressRecord,
  QuestionProgressRecord,
  QuestionReportRecord,
  StudyTimeRecord,
  VideoProgressRecord,
} from '../types';

export class ThinkPlatformDB extends Dexie {
  questionProgress!: EntityTable<QuestionProgressRecord, 'questionId'>;
  videoProgress!: EntityTable<VideoProgressRecord, 'videoId'>;
  pdfProgress!: EntityTable<PdfProgressRecord, 'pdfId'>;
  examAttempts!: EntityTable<ExamAttemptRecord, 'id'>;
  questionReports!: EntityTable<QuestionReportRecord, 'id'>;
  activityLogs!: EntityTable<ActivityLogRecord, 'id'>;
  studyTime!: EntityTable<StudyTimeRecord, 'dateKey'>;

  constructor() {
    super('ThinkPlatformDB');
    this.version(1).stores({
      questionProgress:
        'questionId, canonicalKey, sourceId, section, chapterId, solved, inMistakesList, isFavorite, isSavedForReview, updatedAt',
      videoProgress: 'videoId, chapterId, completed, updatedAt',
      pdfProgress: 'pdfId, chapterId, opened, completed, updatedAt',
      examAttempts: 'id, attemptSignature, sourceId, section, chapterId, createdAt',
      questionReports: '++id, questionId, createdAt',
      activityLogs: '++id, type, createdAt',
      studyTime: 'dateKey, updatedAt',
    });
  }
}

export const db = new ThinkPlatformDB();
