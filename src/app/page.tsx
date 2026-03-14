import InputForm from '@/components/InputForm';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#FDFCFB] px-6 py-16">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16 space-y-4">
          <h1 className="text-5xl font-serif italic text-[#1A1A1A]">
            Guitar Tab Generator
          </h1>
          <p className="text-sm text-gray-400 tracking-wide max-w-lg mx-auto">
            Upload an audio file or paste a YouTube link to extract guitar tablature
          </p>
        </div>
        <InputForm />
      </div>
    </main>
  );
}
