import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import ReceiptRecord, { RECEIPT_DEVICE_STATUSES } from '@/models/receipt-record.model';

export const dynamic = 'force-dynamic';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      { error: 'MONGODB_URI غير مضبوط في إعدادات Vercel' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: 'معرف السجل غير صالح' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const body = (await req.json()) as Record<string, unknown>;
    const status = String(body.deviceStatus ?? '').trim();
    const safeStatus = (RECEIPT_DEVICE_STATUSES as readonly string[]).includes(status) ? status : '';

    const update = {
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

    if (update.deviceId) {
      const escapedDeviceId = update.deviceId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const existing = await ReceiptRecord.findOne({
        _id: { $ne: id },
        deviceId: { $regex: new RegExp(`^${escapedDeviceId}$`, 'i') },
      })
        .select('_id deviceId')
        .lean();

      if (existing) {
        return NextResponse.json(
          { error: `رقم الإيصال "${update.deviceId}" موجود بالفعل ولا يمكن تكراره.` },
          { status: 409 }
        );
      }
    }

    const doc = await ReceiptRecord.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true }
    ).lean();

    if (!doc) {
      return NextResponse.json({ error: 'السجل غير موجود' }, { status: 404 });
    }

    return NextResponse.json({
      record: { ...doc, id: String(doc._id), _id: String(doc._id) },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update receipt record';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      { error: 'MONGODB_URI غير مضبوط في إعدادات Vercel' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: 'معرف السجل غير صالح' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const deleted = await ReceiptRecord.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: 'السجل غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete receipt record';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
