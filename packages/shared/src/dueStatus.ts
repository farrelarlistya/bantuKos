export type RoomOccupancyStatus = "OCCUPIED" | "VACANT";

export type RoomDueStatus =
  | "OVERDUE"
  | "DUE_SOON"
  | "SCHEDULED"
  | "PAID"
  | "VACANT";

export interface RoomDueInput {
  occupancyStatus: RoomOccupancyStatus;
  dueDay: number;
  isPaidForPeriod: boolean;
  now: Date;
}

export interface RoomDueCalculation {
  status: RoomDueStatus;
  label: string;
  detailText: string;
  daysDiff: number | null;
  priorityRank: number;
}

export function calculateRoomDueStatus(input: RoomDueInput): RoomDueCalculation {
  if (input.occupancyStatus === "VACANT") {
    return {
      status: "VACANT",
      label: "Kosong",
      detailText: "Siap diisi penghuni baru",
      daysDiff: null,
      priorityRank: 4,
    };
  }

  if (input.isPaidForPeriod) {
    return {
      status: "PAID",
      label: "Lunas",
      detailText: "Pembayaran bulan ini tercatat",
      daysDiff: null,
      priorityRank: 3,
    };
  }

  const todayDay = input.now.getDate();
  const daysDiff = input.dueDay - todayDay;

  if (daysDiff <= 0) {
    const overdueDays = Math.abs(daysDiff);
    return {
      status: "OVERDUE",
      label: "Jatuh Tempo",
      detailText:
        overdueDays === 0
          ? `Tgl ${input.dueDay} · Hari ini`
          : `Tgl ${input.dueDay} · Telat ${overdueDays} hari`,
      daysDiff,
      priorityRank: 0,
    };
  }

  if (daysDiff <= 3) {
    return {
      status: "DUE_SOON",
      label: `Segera (H-${daysDiff})`,
      detailText: `Jatuh tempo tgl ${input.dueDay}`,
      daysDiff,
      priorityRank: 1,
    };
  }

  return {
    status: "SCHEDULED",
    label: "Terjadwal",
    detailText: `Jatuh tempo tgl ${input.dueDay}`,
    daysDiff,
    priorityRank: 2,
  };
}

export function sortRoomsByPriority<
  T extends { duePriorityRank: number; dueDay: number; code: string }
>(rooms: readonly T[]): T[] {
  return [...rooms].sort((a, b) => {
    if (a.duePriorityRank !== b.duePriorityRank) {
      return a.duePriorityRank - b.duePriorityRank;
    }
    if (a.dueDay !== b.dueDay) {
      return a.dueDay - b.dueDay;
    }
    return a.code.localeCompare(b.code, "id");
  });
}
