import { NextResponse } from 'next/server';
import { connectToDatabase, getMongoDbName, getMongoUri } from '@/lib/db';
import ReceiptRecord, { RECEIPT_DEVICE_STATUSES } from '@/models/receipt-record.model';

export const dynamic = 'force-dynamic';

function pickReceiptFields(body: Record<string, unknown>) {
  const status = String(body.deviceStatus ?? '').trim();
  const safeStatus = (RECEIPT_DEVICE_STATUSES as readonly string[]).includes(status) ? status : '';

  return {
    deviceId: String(body.deviceId ?? '').trim(),
    branch: String(body.branch ?? '').trim(),
    customerName: String(body.customerName ?? '').trim(),
    phone: String(body.phone ?? '').trim(),
    phoneModel: String(body.phoneModel ?? '').trim(),
    imei: String(body.imei ?? '').trim(),
    receivedAt: String(body.receivedAt ?? '').trim(),
    deliveryAt: String(body.deliveryAt ?? '').trim(),
    condition: String(body.condition ?? '').trim(),
    cost: String(body.cost ?? '').trim(),
    paymentMethod: String(body.paymentMethod ?? '').trim(),
    customerComment: String(body.customerComment ?? '').trim(),
    deviceStatus: safeStatus,
    color: String(body.color ?? '').trim(),
    finalCost: String(body.finalCost ?? '').trim(),
    technician: String(body.technician ?? '').trim(),
    actualDeliveryDate: String(body.actualDeliveryDate ?? '').trim(),
    repairedItems: String(body.repairedItems ?? '').trim(),
  };
}

export async function GET(req: Request) {
  if (!getMongoUri()) {
    return NextResponse.json(
      { error: 'MONGODB_URI غير مضبوط في إعدادات Vercel' },
      { status: 503 }
    );
  }

  try {
    const conn = await connectToDatabase();
    const url = new URL(req.url);
    const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 300));
    const status = url.searchParams.get('status')?.trim();

    const query: Record<string, unknown> = {};
    if (status) query.deviceStatus = status;

    const docs = await ReceiptRecord.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const records = docs.map((d) => ({
      ...d,
      id: String(d._id),
      _id: String(d._id),
    }));

    return NextResponse.json({
      database: conn.connection.db?.databaseName || getMongoDbName(),
      collection: 'receipt_records',
      count: records.length,
      records,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch receipt records';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!getMongoUri()) {
    return NextResponse.json(
      { error: 'MONGODB_URI غير مضبوط في إعدادات Vercel' },
      { status: 503 }
    );
  }

  try {
    await connectToDatabase();
    const url = new URL(req.url);
    const upsert = url.searchParams.get('upsert') === '1';
    const body = (await req.json()) as Record<string, unknown>;
    const payload = pickReceiptFields(body);

    if (!payload.deviceId || !payload.customerName || !payload.phone) {
      return NextResponse.json(
        { error: 'رقم الإيصال واسم العميل ورقم الهاتف مطلوبة' },
        { status: 400 }
      );
    }

    if (upsert) {
      const doc = await ReceiptRecord.findOneAndUpdate(
        { deviceId: payload.deviceId },
        { $set: payload },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();

      return NextResponse.json(
        { record: { ...doc, id: String(doc!._id), _id: String(doc!._id) } },
        { status: 200 }
      );
    }

    const doc = await ReceiptRecord.create(payload);
    const obj = doc.toObject();
    return NextResponse.json(
      { record: { ...obj, id: String(obj._id), _id: String(obj._id) } },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save receipt record';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
