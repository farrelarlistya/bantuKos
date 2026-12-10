import { redirect } from "next/navigation";
import { getAppBaseUrl } from "@/lib/bantukos-api";

export const dynamic = "force-dynamic";

export default function MasukRedirectPage() {
  redirect(`${getAppBaseUrl()}/masuk`);
}
