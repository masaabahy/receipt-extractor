import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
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
    receivedBy: String(body.receivedBy ?? '').trim(),
    respondedBy: String(body.respondedBy ?? '').trim(),
    deliveredBy: String(body.deliveredBy ?? '').trim(),
  };
}

export async function GET(req: Request) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      { error: 'MONGODB_URI غير مضبوط في إعدادات Vercel' },
      { status: 503 }
    );
  }

  try {
    await connectToDatabase();
    const url = new URL(req.url);
    const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 300));
    const status = url.searchParams.get('status')?.trim();

    const query: Record<string, unknown> = {};
    if (status) query.deviceStatus = status;

    const docs = await ReceiptRecord.find(query)
      .sort({ receivedAt: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    const records = docs.map((d) => ({
      ...d,
      id: String(d._id),
      _id: String(d._id),
    }));

    return NextResponse.json({ count: records.length, records });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch receipt records';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      { error: 'MONGODB_URI غير مضبوط في إعدادات Vercel' },
      { status: 503 }
    );
  }

  try {
    await connectToDatabase();
    const body = (await req.json()) as Record<string, unknown>;
    const payload = pickReceiptFields(body);

    if (!payload.deviceId || !payload.customerName || !payload.phone) {
      return NextResponse.json(
        { error: 'رقم الإيصال واسم العميل ورقم الهاتف مطلوبة' },
        { status: 400 }
      );
    }

    const escapedDeviceId = payload.deviceId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await ReceiptRecord.findOne({
      deviceId: { $regex: new RegExp(`^${escapedDeviceId}$`, 'i') },
    })
      .select('_id deviceId')
      .lean();

    if (existing) {
      return NextResponse.json(
        { error: `رقم الإيصال "${payload.deviceId}" موجود بالفعل ولا يمكن تكراره.` },
        { status: 409 }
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
