import mongoose from "mongoose";
import { Lead, Notification, PaymentEvent, Provider, Service, Subscription } from "@/lib/models";
import { HttpError } from "@/lib/http";

const globalForMongoose = globalThis as typeof globalThis & {
  mongooseConnection?: Promise<typeof mongoose>;
  mongooseModelsInitialized?: Promise<void>;
};

export async function connectToDatabase(): Promise<typeof mongoose> {
  try {
    if (mongoose.connection.readyState !== 1) {
      const uri = process.env.MONGODB_URI;
      if (!uri) {
        throw new HttpError("MongoDB is not configured. Set MONGODB_URI and retry.", 503);
      }

      globalForMongoose.mongooseConnection ??= mongoose.connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 20,
        bufferCommands: false,
      });
      await globalForMongoose.mongooseConnection;
    }

    globalForMongoose.mongooseModelsInitialized ??= Promise.all([
      Service.init(),
      Provider.init(),
      Lead.init(),
      Subscription.init(),
      PaymentEvent.init(),
      Notification.init(),
    ]).then(() => undefined);
    await globalForMongoose.mongooseModelsInitialized;
    return mongoose;
  } catch (error) {
    globalForMongoose.mongooseConnection = undefined;
    globalForMongoose.mongooseModelsInitialized = undefined;
    if (error instanceof HttpError) throw error;
    const message =
      error instanceof Error
        ? process.env.MONGODB_URI
          ? error.message.split(process.env.MONGODB_URI).join("[redacted MongoDB URI]")
          : error.message
        : "Unknown MongoDB error";
    console.error("MongoDB connection or model initialization failed:", message);
    throw new HttpError("MongoDB is unavailable. Check MONGODB_URI and retry.", 503);
  }
}
