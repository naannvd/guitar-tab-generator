import InputForm from '@/components/InputForm';

export default function Home() {
  return (
    <main className="min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-4 text-gray-900 dark:text-gray-100">
          Guitar Tab Generator
        </h1>
        <p className="text-center text-gray-600 dark:text-gray-400 mb-8">
          Convert audio from YouTube links or uploaded files into playable guitar tablature
        </p>
        <InputForm />
      </div>
    </main>
  );
}
