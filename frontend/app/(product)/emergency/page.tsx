import { ChatPanel } from "@/components/ChatPanel";

export default function EmergencyPage() {
  return (
    <div>
      <h1 className="mb-2 text-xl font-bold text-red-800">জরুরি সহায়তা</h1>
      <p className="mb-4 text-sm text-red-700">৯৯৯ · প্রবাসী বন্ধু ১৬১৩৫</p>
      <ChatPanel intent="emergency" />
    </div>
  );
}