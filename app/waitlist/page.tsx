import type { Metadata } from "next";
import { WaitlistView } from "@/components/waitlist/WaitlistView";

export const metadata: Metadata = {
  title: "Early Access Waitlist",
  description:
    "Reserve your founding spot on Oxyain for priority access to competitive educational games and the iOS TestFlight beta.",
};

export default function WaitlistPage() {
  return <WaitlistView />;
}
