"use client";

import { useEffect, useMemo, useState } from "react";
import { api, type EntitlementsResponse } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";

type EntitlementFeatures = EntitlementsResponse["features"];
export type EntitlementFeatureKey = keyof EntitlementFeatures;

const freeEntitlements: EntitlementsResponse = {
  plan: "free",
  isPro: false,
  expiresAt: null,
  features: {
    aiChatUnlimited: false,
    mockTestUnlimited: false,
    analyticsAdvanced: false,
    roadmapAdvanced: false,
    reviewNotebook: false,
    freeQuotaEnabled: true,
  },
};

export function useEntitlements() {
  const [entitlements, setEntitlements] = useState<EntitlementsResponse>(() => {
    const currentUser = typeof window !== "undefined" ? getCurrentUser() : null;
    const isLocalPro =
      currentUser?.plan?.toLowerCase?.() === "pro" &&
      !!currentUser?.planExpiredAt &&
      new Date(currentUser.planExpiredAt).getTime() > Date.now();

    if (!isLocalPro) {
      return freeEntitlements;
    }

    return {
      plan: "pro",
      isPro: true,
      expiresAt: currentUser?.planExpiredAt ?? null,
      features: {
        aiChatUnlimited: true,
        mockTestUnlimited: true,
        analyticsAdvanced: true,
        roadmapAdvanced: true,
        reviewNotebook: true,
        freeQuotaEnabled: false,
      },
    };
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await api.getEntitlements();
        if (cancelled) return;
        setEntitlements(data);
        setError("");
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Không tải được entitlement.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    const handleUpgrade = () => {
      setLoading(true);
      void load();
    };

    window.addEventListener("getgoals:pro-upgraded", handleUpgrade);
    return () => {
      cancelled = true;
      window.removeEventListener("getgoals:pro-upgraded", handleUpgrade);
    };
  }, []);

  const hasFeature = useMemo(
    () => (feature: EntitlementFeatureKey) => Boolean(entitlements.features?.[feature]),
    [entitlements.features],
  );

  return {
    entitlements,
    loading,
    error,
    isPro: entitlements.isPro,
    hasFeature,
  };
}
