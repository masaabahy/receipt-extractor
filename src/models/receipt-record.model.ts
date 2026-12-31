import mongoose, { Schema, type Document } from 'mongoose';

export const RECEIPT_DEVICE_STATUSES = [
  'منتهي ولم يتم التسليم',
  'منتهي وتم التسليم',
  'جاري العمل عليه',
  'رفض من قبل العميل',
  'رفض من قبل مركز الصيانه',
] as const;

export type ReceiptDeviceStatus = (typeof RECEIPT_DEVICE_STATUSES)[number] | '';

export interface IReceiptRecord extends Document {
  deviceId: string;
  branch: string;
  customerName: string;
  phone: string;
  phoneModel: string;
  imei: string;
  receivedAt: string;
  condition: string;
  cost: string;
  paymentMethod: string;
  customerComment: string;
  deviceStatus: ReceiptDeviceStatus;
  color: string;
  finalCost: string;
  technician: string;
  actualDeliveryDate: string;
  repairedItems: string;
  receivedBy: string;
  respondedBy: string;
  deliveredBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReceiptRecordSchema = new Schema<IReceiptRecord>(
  {
    deviceId: { type: String, required: true, trim: true, index: true },
    branch: { type: String, default: '', trim: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    phoneModel: { type: String, default: '', trim: true },
    imei: { type: String, default: '', trim: true },
    receivedAt: { type: String, default: '', trim: true },
    condition: { type: String, default: '', trim: true },
    cost: { type: String, default: '', trim: true },
    paymentMethod: { type: String, default: '', trim: true },
    customerComment: { type: String, default: '', trim: true },
    deviceStatus: {
      type: String,
      enum: [...RECEIPT_DEVICE_STATUSES, ''],
      default: '',
      index: true,
    },
    color: { type: String, default: '', trim: true },
    finalCost: { type: String, default: '', trim: true },
    technician: { type: String, default: '', trim: true },
    actualDeliveryDate: { type: String, default: '', trim: true },
    repairedItems: { type: String, default: '', trim: true },
    receivedBy: { type: String, default: '', trim: true },
    respondedBy: { type: String, default: '', trim: true },
    deliveredBy: { type: String, default: '', trim: true },
  },
  {
    timestamps: true,
    collection: 'receipt_records',
  }
);

const ReceiptRecord =
  mongoose.models.ReceiptRecord ||
  mongoose.model<IReceiptRecord>('ReceiptRecord', ReceiptRecordSchema);

export default ReceiptRecord;
