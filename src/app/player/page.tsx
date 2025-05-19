import AudioPlayer from "@/components/player/AudioPlayer";

export default function PlayerPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-center text-primary">Audio Player Module</h1>
      <AudioPlayer />
    </div>
  );
}
