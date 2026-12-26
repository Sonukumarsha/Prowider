import { randomInt } from "node:crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { selectProviderCodes } from "@/lib/distribution-policy";
import { HttpError } from "@/lib/http";
import { Lead, Notification, Provider, Service } from "@/lib/models";
import { deliverLeadNotifications } from "@/lib/notifications";
import { broadcastDashboardUpdate } from "@/lib/realtime";
import { enquirySchema } from "@/lib/validators";
import type { z } from "zod";

type Enquiry = z.infer<typeof enquirySchema>;

class RetryAssignmentError extends Error {}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function createAssignedLead(input: Enquiry) {
  await connectToDatabase();
  const normalizedMobile = input.mobile.replace(/\D/g, "");
  if (normalizedMobile.length < 7 || normalizedMobile.length > 15) {
    throw new HttpError("Enter a phone number with 7 to 15 digits.", 400);
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const session = await mongoose.startSession();
    let result:
      | {
          leadId: mongoose.Types.ObjectId;
          assignments: Array<{ providerCode: string; providerName: string }>;
        }
      | undefined;

    try {
      await session.withTransaction(async () => {
        const service = await Service.findOne({ code: input.serviceCode })
          .session(session)
          .exec();
        if (!service) throw new HttpError("Select a valid service.", 400);

        const existing = await Lead.exists({
          mobileNormalized: normalizedMobile,
          serviceCode: service.code,
        }).session(session);
        if (existing) {
          throw new HttpError(
            "An enquiry for this mobile number and service already exists.",
            409,
          );
        }

        const allCodes = [
          ...service.mandatoryProviderCodes,
          ...service.candidateProviderCodes,
        ];
        const providers = await Provider.find({ code: { $in: allCodes } })
          .session(session)
          .exec();
        const providerByCode = new Map(providers.map((provider) => [provider.code, provider]));
        const now = new Date();
        const currentMonth = monthKey(now);
        const canReceiveLead = (code: string) => {
          const provider = providerByCode.get(code);
          return (
            provider !== undefined &&
            provider.isActive &&
            (!provider.subscriptionExpiresAt || provider.subscriptionExpiresAt > now) &&
            (provider.quotaMonth === currentMonth
              ? provider.monthlyLeadCount
              : 0) < provider.monthlyQuota
          );
        };

        for (const code of service.mandatoryProviderCodes) {
          if (!canReceiveLead(code)) {
            throw new HttpError(
              `Mandatory provider ${code} is inactive, missing, or has reached its monthly quota.`,
              409,
            );
          }
        }

        let selection: ReturnType<typeof selectProviderCodes>;
        try {
          selection = selectProviderCodes(
            service.mandatoryProviderCodes,
            service.candidateProviderCodes,
            service.additionalProviderCount,
            service.rotationCursor,
            canReceiveLead,
          );
        } catch (error) {
          throw new HttpError(
            error instanceof Error &&
              error.message === "Not enough eligible candidate providers."
              ? "There are not enough active providers with available quota to distribute this enquiry."
              : "Provider capacity is unavailable.",
            409,
          );
        }
        const { selectedCodes, nextCursor } = selection;

        for (const code of selectedCodes) {
          const updated = await Provider.collection.updateOne(
            {
              code,
              isActive: true,
              $or: [
                { subscriptionExpiresAt: null },
                { subscriptionExpiresAt: { $gt: now } },
              ],
              $expr: {
                $lt: [
                  {
                    $cond: [
                      { $eq: ["$quotaMonth", currentMonth] },
                      "$monthlyLeadCount",
                      0,
                    ],
                  },
                  "$monthlyQuota",
                ],
              },
            },
            [
              {
                $set: {
                  monthlyLeadCount: {
                    $add: [
                      {
                        $cond: [
                          { $eq: ["$quotaMonth", currentMonth] },
                          "$monthlyLeadCount",
                          0,
                        ],
                      },
                      1,
                    ],
                  },
                  quotaMonth: currentMonth,
                },
              },
            ],
            { session },
          );
          if (updated.modifiedCount !== 1) throw new RetryAssignmentError();
        }

        await Service.updateOne(
          { _id: service._id },
          { $set: { rotationCursor: nextCursor } },
          { session },
        );

        const assignments = selectedCodes.map((code) => {
          const provider = providerByCode.get(code);
          if (!provider) throw new RetryAssignmentError();
          return {
            providerCode: provider.code,
            providerName: provider.name,
            assignedAt: now,
            mandatory: service.mandatoryProviderCodes.includes(code),
          };
        });
        const [lead] = await Lead.create(
          [
            {
              name: input.name,
              mobile: input.mobile.trim(),
              mobileNormalized: normalizedMobile,
              city: input.city,
              serviceCode: service.code,
              serviceName: service.name,
              description: input.description,
              assignments,
            },
          ],
          { session },
        );
        await Notification.insertMany(
          assignments.map((assignment) => ({
            leadId: lead._id,
            providerCode: assignment.providerCode,
            payload: {
              providerCode: assignment.providerCode,
              providerName: assignment.providerName,
              lead: {
                id: lead._id.toString(),
                name: lead.name,
                mobile: lead.mobile,
                city: lead.city,
                service: lead.serviceName,
                description: lead.description,
              },
            },
          })),
          { session },
        );
        result = { leadId: lead._id, assignments };
      });

      if (!result) throw new Error("Lead transaction completed without a result.");
      broadcastDashboardUpdate();
      void deliverLeadNotifications(result.leadId.toString()).catch((error: unknown) => {
        console.error("Could not start lead notification delivery:", error);
      });
      return result;
    } catch (error) {
      if (error instanceof RetryAssignmentError && attempt < 3) continue;
      throw error;
    } finally {
      await session.endSession();
    }
  }

  throw new HttpError("Provider capacity changed during assignment. Please retry.", 503);
}

export function createTestMobile(): string {
  return String(randomInt(100_000_000_000, 999_999_999_999));
}
