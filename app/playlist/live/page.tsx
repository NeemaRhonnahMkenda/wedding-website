export default function LivePlaylistPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-purple-50 p-8">

      <div className="max-w-6xl mx-auto">

        <h1 className="text-6xl text-center font-bold text-purple-900 mb-4">
          Our Wedding Playlist
        </h1>

        <p className="text-center text-xl text-gray-600 mb-10">
          Listen to the music we've selected for our special day ❤️
        </p>

        <div className="bg-white rounded-3xl shadow-xl p-6">

          <iframe
            src="https://open.spotify.com/embed/playlist/0zmFcWxwF5oUSObPFA9P2q?utm_source=generator"
            width="100%"
            height="700"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="rounded-2xl"
          />

        </div>

      </div>

    </main>
  );
}