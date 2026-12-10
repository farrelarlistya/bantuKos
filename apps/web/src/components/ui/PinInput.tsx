import type { InputHTMLAttributes } from "react";

const SUPPORTS_WEBKIT_TEXT_SECURITY =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("-webkit-text-security", "disc");

export interface PinInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange" | "maxLength" | "inputMode"
  > {
  value: string;
  onChangeValue: (nextDigits: string) => void;
  length?: number;
}

/**
 * Input PIN 6 angka berbasis type="text" + CSS -webkit-text-security: disc.
 * Menghindari dialog "Simpan sandi" & "Ubah sandi" bawaan browser setelah masuk,
 * sambil tetap menyamarkan angka PIN dan memunculkan papan ketik angka di HP.
 */
export function PinInput({
  value,
  onChangeValue,
  length = 6,
  className = "",
  placeholder = "••••••",
  ...rest
}: PinInputProps) {
  const handleChange = (raw: string) => {
    if (SUPPORTS_WEBKIT_TEXT_SECURITY) {
      onChangeValue(raw.replace(/\D/g, "").slice(0, length));
      return;
    }

    // Fallback untuk browser tanpa -webkit-text-security (mis. Firefox desktop)
    const addedDigits = raw.replace(/[•\D]/g, "");
    if (addedDigits.length > 0) {
      if (raw.includes("•")) {
        onChangeValue((value + addedDigits).slice(0, length));
      } else {
        onChangeValue(addedDigits.slice(0, length));
      }
      return;
    }

    if (raw.length < value.length) {
      onChangeValue(value.slice(0, raw.length));
    }
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={length}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      data-lpignore="true"
      data-1p-ignore="true"
      data-bwignore="true"
      data-form-type="other"
      placeholder={placeholder}
      value={SUPPORTS_WEBKIT_TEXT_SECURITY ? value : "•".repeat(value.length)}
      onChange={(e) => handleChange(e.target.value)}
      className={`${SUPPORTS_WEBKIT_TEXT_SECURITY ? "pin-mask " : ""}${className}`}
    />
  );
}
