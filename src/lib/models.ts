import mongoose, { Schema, type InferSchemaType } from "mongoose";

const serviceSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    mandatoryProviderCodes: { type: [String], required: true },
    candidateProviderCodes: { type: [String], required: true },
    additionalProviderCount: { type: Number, required: true, min: 0 },
    rotationCursor: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true },
);

const providerSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    serviceCodes: { type: [String], required: true },
    isActive: { type: Boolean, default: true, required: true },
    monthlyQuota: { type: Number, default: 10, min: 1, required: true },
    quotaMonth: { type: String, default: "", required: true },
    monthlyLeadCount: { type: Number, default: 0, min: 0, required: true },
    subscriptionExpiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const assignmentSchema = new Schema(
  {
    providerCode: { type: String, required: true },
    providerName: { type: String, required: true },
    assignedAt: { type: Date, required: true, default: Date.now },
    mandatory: { type: Boolean, required: true },
  },
  { _id: false },
);

const leadSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true },
    mobileNormalized: { type: String, required: true },
    city: { type: String, required: true, trim: true },
    serviceCode: { type: String, required: true, index: true },
    serviceName: { type: String, required: true },
    description: { type: String, required: true, trim: true },
    assignments: { type: [assignmentSchema], required: true },
  },
  { timestamps: true },
);
leadSchema.index({ mobileNormalized: 1, serviceCode: 1 }, { unique: true });
leadSchema.index({ createdAt: -1 });

const subscriptionSchema = new Schema(
  {
    providerCode: { type: String, required: true, index: true },
    plan: { type: String, enum: ["monthly"], required: true },
    amountMinor: { type: Number, required: true },
    currency: { type: String, required: true, default: "INR" },
    idempotencyKey: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["pending", "active", "failed"],
      default: "pending",
      required: true,
    },
    paymentEventId: { type: String, default: null },
  },
  { timestamps: true },
);

const paymentEventSchema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },
    receivedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

const notificationSchema = new Schema(
  {
    leadId: { type: Schema.Types.ObjectId, ref: "Lead", required: true },
    providerCode: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "failed"],
      default: "pending",
      required: true,
    },
    attempts: { type: Number, default: 0, min: 0, required: true },
    maxAttempts: { type: Number, default: 8, min: 1, required: true },
    nextAttemptAt: { type: Date, default: Date.now, required: true },
    lastError: { type: String, default: null },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true },
);
notificationSchema.index({ status: 1, nextAttemptAt: 1 });
notificationSchema.index({ leadId: 1, providerCode: 1 }, { unique: true });

export type ServiceDocument = InferSchemaType<typeof serviceSchema>;
export type ProviderDocument = InferSchemaType<typeof providerSchema>;
export type LeadDocument = InferSchemaType<typeof leadSchema>;
export type SubscriptionDocument = InferSchemaType<typeof subscriptionSchema>;
export type NotificationDocument = InferSchemaType<typeof notificationSchema>;

export const Service =
  mongoose.models.Service ?? mongoose.model("Service", serviceSchema);
export const Provider =
  mongoose.models.Provider ?? mongoose.model("Provider", providerSchema);
export const Lead = mongoose.models.Lead ?? mongoose.model("Lead", leadSchema);
export const Subscription =
  mongoose.models.Subscription ??
  mongoose.model("Subscription", subscriptionSchema);
export const PaymentEvent =
  mongoose.models.PaymentEvent ??
  mongoose.model("PaymentEvent", paymentEventSchema);
export const Notification =
  mongoose.models.Notification ??
  mongoose.model("Notification", notificationSchema);
