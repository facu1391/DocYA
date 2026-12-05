import { Suspense } from "react";
import PayPalPaymentScreen from "@/components/pedir/PayPalPaymentScreen";

export default function PayPalPaymentPage() {
  return <Suspense fallback={null}><PayPalPaymentScreen /></Suspense>;
}
