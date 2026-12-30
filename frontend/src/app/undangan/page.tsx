import { FormUndangan } from "@/components/auth/form-undangan";

export const metadata = { title: "Terima undangan", robots: { index: false, follow: false } };

export default function Page() {
  return <FormUndangan />;
}
