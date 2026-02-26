import mysql, { Pool, RowDataPacket } from "mysql2/promise";
import { generateShareSlug } from "@/lib/papersnap";
import { PaperSummary, PaperSummarySchema } from "@/lib/types";

type DocumentInsertInput = {
  filename: string;
  textContent: string;
  summaryJson: PaperSummary;
  sourceStoragePath?: string;
};

type DocumentRow = RowDataPacket & {
  id: string;
  created_at: Date | string;
  filename: string;
  text_content: string;
  summary_json: unknown;
  share_slug: string;
  source_storage_path: string | null;
};

export type StoredDocument = {
  id: string;
  createdAt: string;
  filename: string;
  textContent: string;
  summaryJson: PaperSummary;
  shareSlug: string;
  sourceStoragePath: string | null;
};

let pool: Pool | null = null;

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!pool) {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 5,
      supportBigNumbers: true,
    });
  }

  return pool;
}

function parseSummaryJson(summaryJson: unknown) {
  if (typeof summaryJson === "string") {
    return JSON.parse(summaryJson);
  }
  return summaryJson;
}

function mapRow(row: DocumentRow): StoredDocument {
  const summary = PaperSummarySchema.parse(parseSummaryJson(row.summary_json));
  const createdAt =
    row.created_at instanceof Date
      ? row.created_at.toISOString()
      : new Date(row.created_at).toISOString();

  return {
    id: row.id,
    createdAt,
    filename: row.filename,
    textContent: row.text_content,
    summaryJson: summary,
    shareSlug: row.share_slug,
    sourceStoragePath: row.source_storage_path,
  };
}

/**
 * Inserts a processed paper document and returns the stored record.
 * Share slug is retried on unique collisions.
 */
export async function insertDocument(input: DocumentInsertInput) {
  const db = getPool();

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const shareSlug = generateShareSlug();
    const id = crypto.randomUUID();

    try {
      await db.execute(
        `
        insert into documents (
          id,
          filename,
          text_content,
          summary_json,
          share_slug,
          source_storage_path
        ) values (?, ?, ?, ?, ?, ?)
        `,
        [
          id,
          input.filename,
          input.textContent,
          JSON.stringify(input.summaryJson),
          shareSlug,
          input.sourceStoragePath ?? null,
        ],
      );

      const [rows] = await db.execute<DocumentRow[]>(
        `select * from documents where id = ? limit 1`,
        [id],
      );

      return mapRow(rows[0]!);
    } catch (error) {
      const mysqlError = error as { code?: string; errno?: number };
      if (mysqlError.code === "ER_DUP_ENTRY") {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Failed to generate unique share link. Please try again.");
}

export async function getDocumentByShareSlug(shareSlug: string) {
  const db = getPool();
  const [rows] = await db.execute<DocumentRow[]>(
    `select * from documents where share_slug = ? limit 1`,
    [shareSlug],
  );
  const row = rows[0];
  return row ? mapRow(row) : null;
}
