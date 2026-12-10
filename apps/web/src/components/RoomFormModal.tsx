import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  formatWhatsappLocal,
  getUtilityRoomRentHint,
  RoomMutationInputSchema,
  type RoomOccupancyStatus,
  type UtilityModel,
} from "@bantukos/shared";
import { useAuth } from "../context/AuthContext";
import { Field, Modal } from "./ui";
import { ApiError } from "../lib/api";

export interface RoomFormInitialValues {
  code: string;
  floorLabel: string;
  monthlyRent: number;
  dueDay: number;
  occupancyStatus: RoomOccupancyStatus;
  activeTenantName: string | null;
  activeTenantWhatsapp: string | null;
}

export interface RoomFormModalProps {
  open: boolean;
  title: string;
  submitLabel: string;
  initialValues?: RoomFormInitialValues;
  defaultOccupancy?: RoomOccupancyStatus;
  utilityModel?: UtilityModel;
  onClose: () => void;
  onSubmit: (values: {
    code: string;
    floorLabel: string;
    monthlyRent: number;
    dueDay: number;
    occupancyStatus: RoomOccupancyStatus;
    activeTenantName: string | null;
    activeTenantWhatsapp: string | null;
  }) => Promise<void>;
}

export function RoomFormModal({
  open,
  title,
  submitLabel,
  initialValues,
  defaultOccupancy = "OCCUPIED",
  utilityModel,
  onClose,
  onSubmit,
}: RoomFormModalProps) {
  const { user } = useAuth();
  const resolvedUtilityModel = utilityModel ?? user?.kos?.utilityModel;
  const [code, setCode] = useState("");
  const [floorLabel, setFloorLabel] = useState("Lantai 1");
  const [monthlyRentText, setMonthlyRentText] = useState("");
  const [dueDayText, setDueDayText] = useState("10");
  const [occupancyStatus, setOccupancyStatus] =
    useState<RoomOccupancyStatus>(defaultOccupancy);
  const [tenantName, setTenantName] = useState("");
  const [tenantWhatsapp, setTenantWhatsapp] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const initialValuesRef = useRef(initialValues);
  initialValuesRef.current = initialValues;
  const defaultOccupancyRef = useRef(defaultOccupancy);
  defaultOccupancyRef.current = defaultOccupancy;

  useEffect(() => {
    if (!open) return;
    const init = initialValuesRef.current;
    const defOcc = defaultOccupancyRef.current;
    if (init) {
      setCode(init.code);
      setFloorLabel(init.floorLabel);
      setMonthlyRentText(String(init.monthlyRent));
      setDueDayText(String(init.dueDay));
      setOccupancyStatus(defOcc ?? init.occupancyStatus);
      setTenantName(init.activeTenantName ?? "");
      setTenantWhatsapp(
        init.activeTenantWhatsapp
          ? formatWhatsappLocal(init.activeTenantWhatsapp)
          : ""
      );
    } else {
      setCode("");
      setFloorLabel("Lantai 1");
      setMonthlyRentText("");
      setDueDayText("10");
      setOccupancyStatus(defOcc);
      setTenantName("");
      setTenantWhatsapp("");
    }
    setFieldErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const rentDigits = Number(monthlyRentText.replace(/\D/g, ""));
    const dueDayNum = Number(dueDayText.replace(/\D/g, ""));

    const rawPayload = {
      code,
      floorLabel,
      monthlyRent: rentDigits,
      dueDay: dueDayNum,
      occupancyStatus,
      activeTenantName: occupancyStatus === "OCCUPIED" ? tenantName : null,
      activeTenantWhatsapp: occupancyStatus === "OCCUPIED" ? tenantWhatsapp : null,
    };

    const parsed = RoomMutationInputSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_form";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setFormError(parsed.error.issues[0]?.message ?? "Periksa kembali isian kamar.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(rawPayload);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setFormError("Gagal menyimpan data kamar. Silakan coba lagi.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-11 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="room-form-modal"
            disabled={submitting}
            className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : submitLabel}
          </button>
        </>
      }
    >
      <form
        id="room-form-modal"
        onSubmit={handleSubmit}
        className="max-h-[68vh] space-y-4 overflow-y-auto pr-1"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Kode Kamar" error={fieldErrors.code}>
            {(props) => (
              <input
                {...props}
                type="text"
                placeholder="Contoh: A-07"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
              />
            )}
          </Field>

          <Field label="Lantai / Lokasi" error={fieldErrors.floorLabel}>
            {(props) => (
              <input
                {...props}
                type="text"
                placeholder="Contoh: Lantai 1"
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
                className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label="Harga Sewa Bulanan (Rp)"
            hint={getUtilityRoomRentHint(resolvedUtilityModel)}
            error={fieldErrors.monthlyRent}
          >
            {(props) => (
              <input
                {...props}
                type="text"
                inputMode="numeric"
                placeholder="1150000"
                value={monthlyRentText}
                onChange={(e) => setMonthlyRentText(e.target.value.replace(/\D/g, ""))}
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
              />
            )}
          </Field>

          <Field
            label="Tanggal Jatuh Tempo (1–28)"
            hint="Maksimal tgl 28 agar aman di Februari"
            error={fieldErrors.dueDay}
          >
            {(props) => (
              <input
                {...props}
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="10"
                value={dueDayText}
                onChange={(e) => setDueDayText(e.target.value.replace(/\D/g, "").slice(0, 2))}
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
              />
            )}
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink-primary">Status Kamar</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "OCCUPIED", label: "Terisi Penghuni" },
                { value: "VACANT", label: "Kamar Kosong" },
              ] as const
            ).map((opt) => {
              const active = occupancyStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setOccupancyStatus(opt.value)}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-brand-forest text-white"
                      : "bg-bg-page text-ink-secondary hover:bg-bg-surface hover:text-ink-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {occupancyStatus === "OCCUPIED" ? (
          <div className="space-y-3 rounded-2xl bg-bg-page p-4">
            <Field label="Nama Penghuni" error={fieldErrors.activeTenantName}>
              {(props) => (
                <input
                  {...props}
                  type="text"
                  placeholder="Contoh: Budi Santoso"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
                />
              )}
            </Field>

            <Field
              label="Nomor WhatsApp Penghuni"
              hint="Contoh: 081234567890"
              error={fieldErrors.activeTenantWhatsapp}
            >
              {(props) => (
                <input
                  {...props}
                  type="tel"
                  inputMode="tel"
                  placeholder="081234567890"
                  value={tenantWhatsapp}
                  onChange={(e) => setTenantWhatsapp(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
                />
              )}
            </Field>
          </div>
        ) : null}

        {formError ? (
          <div
            role="alert"
            className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-medium text-status-danger ring-1 ring-status-danger-border"
          >
            {formError}
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
