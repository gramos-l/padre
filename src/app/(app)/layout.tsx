import { TabBar } from "@/components/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app flex-1 flex flex-col">
      {children}
      <TabBar />
    </div>
  );
}
