"use client";

import { tr } from "@/lib/i18n";
import React, { useState } from "react";
import { useParams } from "next/navigation";
import { venueService } from "@/lib/api";
import { useTelegramBackButton } from "@/lib/telegram";
import { useGoBack } from "@/lib/use-go-back";
import { useApiQuery } from "@/lib/use-api";
import MenuPackagesScreen from "@/components/toyxona-menu/menu-packages-screen";
import { toMenuPackage } from "@/components/toyxona-menu/types";

/**
 * To'yxona menyu paketlari (to'yxona sahifasidan). Mehmonlar soni bron oqimida tanlanadi,
 * shuning uchun bu yerda narxlar 1 kishi uchun; "Bron qilish" to'yxona sahifasiga qaytaradi.
 */
export default function ToyxonaMenuPage() {
  const { id } = useParams<{ id: string }>();
  const venueId = Number(id);
  const detail = useApiQuery(venueId > 0 ? `venue:${venueId}` : null, () => venueService.getVenueDetail(venueId));
  const catering = useApiQuery(venueId > 0 ? `catering:${venueId}` : null, () => venueService.getCateringPackages(venueId));
  const venue = detail.state.status === "success" ? detail.state.data.venue : null;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const goBack = useGoBack(`/toyxona/${id}`);
  useTelegramBackButton(goBack);

  return (
    <div className="fixed inset-0 z-[60] max-w-md mx-auto">
      <MenuPackagesScreen
        venueName={venue?.name ?? ""}
        capacityMax={venue?.capacity_max}
        guests={0}
        state={
          catering.state.status === "success"
            ? { status: "success", packages: catering.state.data.map(toMenuPackage) }
            : catering.state.status === "error"
              ? { status: "error", retry: catering.retry }
              : { status: "loading" }
        }
        selectedId={selectedId}
        onSelect={setSelectedId}
        onClose={goBack}
        confirmLabel={tr("Bron qilish")}
        onConfirm={goBack}
      />
    </div>
  );
}
