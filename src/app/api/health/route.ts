import { NextResponse } from 'next/server';
import { connectToDatabase, getMongoDbName, getMongoUri } from '@/lib/db';
import ReceiptRecord from '@/models/receipt-record.model';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!getMongoUri()) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'MONGODB_URI غير مضبوط في متغيرات البيئة على Vercel.' },
      { status: 503 }
    );
  }

  try {
    const conn = await connectToDatabase();
    const count = await ReceiptRecord.countDocuments();
    return NextResponse.json({
      ok: true,
      configured: true,
      database: conn.connection.db?.databaseName || getMongoDbName(),
      collection: 'receipt_records',
      count,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Database connection error';
    return NextResponse.json({ ok: false, configured: true, error: message }, { status: 500 });
  }
}
