import AudioEditor from "@/components/editor/AudioEditor";

export default function AudioEditorPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-center text-primary">Audio Editor Module</h1>
      <AudioEditor />
    </div>
  );
}
