import AutoSegueDetector from "@/components/ai/AutoSegueDetector";

export default function AutoSeguePage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-center text-primary">Auto Segue Detection Module</h1>
      <AutoSegueDetector />
    </div>
  );
}
