import { connectToDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { Lead, Notification, Provider, Service } from "@/lib/models";
import type { Types } from "mongoose";

export const runtime = "nodejs";

type DashboardLeadProjection = {
  _id: Types.ObjectId;
  name: string;
  mobile: string;
  city: string;
  serviceName: string;
  assignments: Array<{ providerCode: string; mandatory: boolean }>;
  createdAt: Date;
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(params.get("limit") ?? "10", 10) || 10),
    );
    const serviceCode = params.get("service");
    const search = (params.get("search") ?? "").trim().slice(0, 100);
    const filter: Record<string, unknown> = {};
    if (/^SVC-[1-3]$/.test(serviceCode ?? "")) filter.serviceCode = serviceCode;
    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: pattern }, { mobile: pattern }, { city: pattern }];
    }

    const [providers, services, leads, totalLeads, failedNotifications, pendingNotifications] =
      await Promise.all([
        Provider.find()
          .sort({ code: 1 })
          .select("code name email serviceCodes isActive monthlyQuota quotaMonth monthlyLeadCount subscriptionExpiresAt")
          .lean()
          .exec(),
        Service.find().sort({ code: 1 }).select("code name -_id").lean().exec(),
        Lead.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .select("name mobile city serviceName assignments.providerCode assignments.mandatory createdAt")
          .lean()
          .exec(),
        Lead.countDocuments(filter),
        Notification.countDocuments({ status: "failed" }),
        Notification.countDocuments({ status: { $in: ["pending", "processing"] } }),
      ]);

    const currentMonth = new Date().toISOString().slice(0, 7);
    const now = new Date();
    const providerSummaries = providers.map((provider) => ({
      code: provider.code,
      name: provider.name,
      email: provider.email,
      serviceCodes: provider.serviceCodes,
      monthlyQuota: provider.monthlyQuota,
      isActive:
        provider.isActive &&
        (!provider.subscriptionExpiresAt || provider.subscriptionExpiresAt > now),
      monthlyLeadCount:
        provider.quotaMonth === currentMonth ? provider.monthlyLeadCount : 0,
    }));
    const dashboardLeads = leads.map((lead: DashboardLeadProjection) => ({
      _id: lead._id,
      name: lead.name,
      mobile: lead.mobile,
      city: lead.city,
      serviceName: lead.serviceName,
      assignments: lead.assignments.map((assignment) => ({
        providerCode: assignment.providerCode,
        mandatory: assignment.mandatory,
      })),
      createdAt: lead.createdAt,
    }));

    return Response.json({
      providers: providerSummaries,
      services,
      leads: dashboardLeads,
      metrics: {
        totalLeads: await Lead.countDocuments(),
        activeProviders: providerSummaries.filter((provider) => provider.isActive).length,
        monthlyAssignments: providerSummaries.reduce(
          (sum, provider) => sum + provider.monthlyLeadCount,
          0,
        ),
        failedNotifications,
        pendingNotifications,
      },
      pagination: {
        page,
        limit,
        total: totalLeads,
        pages: Math.max(1, Math.ceil(totalLeads / limit)),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
