"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useUIStore from "../../stores/useUIStore";

export default function SavesPage() {
  const router = useRouter();
  const openSavesModal = useUIStore((state) => state.openSavesModal);

  useEffect(() => {
    openSavesModal();
    router.replace("/");
  }, [openSavesModal, router]);

  return null;
}
