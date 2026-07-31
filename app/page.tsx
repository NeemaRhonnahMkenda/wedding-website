import Image from "next/image";

export default function Home() {
  // Timeline data: Easily edit descriptions, dates, and image paths here.
  const timelineEvents = [
    {
      date: "June 3rd, 2021",
      title: "The One When We Started Dating",
      description: "The day we chose each other and our story truly began. [Add a sweet memory here]",
      imagePlaceholder: "Add your first picture together",
    },
    {
      date: "February 14th, 2022",
      title: "The One At The Japanese Restaurant",
      description: "[Add a memory of your first Valentine's Day together]",
      imagePlaceholder: "Add a Valentine's memory",
    },
    {
      date: "June 3rd, 2022",
      title: "The One Year Anniversary",
      description: "365 days of love, laughter, and learning about each other. [Add your anniversary highlight]",
      imagePlaceholder: "Add a 1st anniversary picture",
    },
    {
      date: "February 14th, 2023",
      title: "The One With the Three-Course Date",
      description: "[Add a memory from this special day]",
      imagePlaceholder: "Add a Valentine's memory",
    },
    {
      date: "June 3rd, 2023",
      title: "The One Where Love Came With Fries",
      description: "Our bond grows stronger with every passing year. [Add your anniversary highlight]",
      imagePlaceholder: "Add a 2nd anniversary picture",
    },
    {
      date: "February 14th, 2024",
      title: "The One With the Love Songs",
      description: "[Add a memory from this special day]",
      imagePlaceholder: "Add a Valentine's memory",
    },
    {
      date: "June 3rd, 2024",
      title: "The One With the Sweet and Sour Love Story",
      description: "Three years of choosing each other every single day. [Add your anniversary highlight]",
      imagePlaceholder: "Add a 3rd anniversary picture",
    },
    {
      date: "December 28th, 2024",
      title: "The One Where Love Met Tradition",
      description: "First time our families met and blessed our relationship. [Add highlight]",
      imagePlaceholder: "Add a 1st meeting picture",
    },
    {
      date: "February 14th, 2025",
      title: "The One Where the Distance Lost",
      description: "[Add a memory from this special day]",
      imagePlaceholder: "Add a Valentine's memory",
    },
    {
      date: "June 3rd, 2025",
      title: "The One Where Love Was All You Could Eat",
      description: "[Add your anniversary highlight]",
      imagePlaceholder: "Add a 4th anniversary picture",
    },
    {
      date: "February 14th, 2026",
      title: "The One Before the Ring",
      description: "Little did we know what the next few months would hold... [Add a memory here]",
      imagePlaceholder: "Add a Valentine's memory",
    },
    {
      date: "June 3rd, 2026",
      title: "The One With The Proposal",
      description: "Five years exactly from the day we started dating, we promised each other forever. [Detail the proposal story here!]",
      imagePlaceholder: "Add the proposal picture here!",
    },
  ];

  return (
    <div className="min-h-screen text-zinc-200 font-sans selection:bg-zinc-400 selection:text-white overflow-x-hidden">
      
      {/* Hero Section */}
      <header className="relative flex flex-col items-center justify-center min-h-[70vh] py-32 px-6 text-center border-b border-zinc-900 overflow-hidden">
        
        {/* Responsive Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/heroimage.jpg"
            alt="Michael and Neema"
            fill
            priority
            className="object-cover grayscale opacity-70"
          />
          {/* Gradient Overlay to ensure text readability and blend into the background */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/50 to-black"></div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl">
          <h2 className="text-sm uppercase tracking-[0.3em] text-zinc-400 mb-6 drop-shadow-md">
            A Love Story
          </h2>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-serif text-white tracking-tight mb-8 drop-shadow-lg">
            Michael & Neema
          </h1>
          <p className="max-w-xl text-lg md:text-xl text-zinc-300 italic font-serif drop-shadow-md">
            From the moment we met to the promise of forever.
          </p>
        </div>
      </header>

      {/* Timeline Section */}
      <main className="relative max-w-6xl mx-auto py-24 px-4 sm:px-6">
        
        {/* The Central Line (Adjusts to left on mobile) */}
        <div className="absolute top-24 bottom-24 left-8 md:left-1/2 w-[1px] bg-zinc-800 -translate-x-1/2"></div>

        <div className="relative w-full">
          {timelineEvents.map((event, index) => {
            // Determine if the item should fall on the left or right side on desktop
            const isEven = index % 2 === 0;

            return (
              <div 
                key={index} 
                className={`relative flex flex-col md:flex-row items-center w-full mb-24 group ${
                  isEven ? 'md:flex-row-reverse' : ''
                }`}
              >
                
                {/* Timeline Dot (Adjusts to left on mobile, center on desktop) */}
                <div className="absolute left-8 md:left-1/2 w-4 h-4 bg-black border-2 border-zinc-600 rounded-full -translate-x-1/2 z-10 ring-8 ring-black group-hover:border-white transition-colors duration-300"></div>

                {/* Invisible Spacer for desktop alternating layout */}
                <div className="hidden md:block w-1/2"></div>

                {/* Content Box */}
                {/* Mobile: Padded from left line. Desktop: Padded away from center line */}
                <div 
                  className={`w-full md:w-1/2 pl-16 md:pl-0 flex flex-col ${
                    isEven ? 'md:pr-16 md:items-end md:text-right' : 'md:pl-16 md:items-start md:text-left'
                  }`}
                >
                  <div className={`flex flex-col gap-5 max-w-lg w-full ${isEven ? 'md:items-end' : 'md:items-start'}`}>
                    
                    {/* Text Area */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                        {event.date}
                      </span>
                      <h3 className="text-2xl font-serif text-white">
                        {event.title}
                      </h3>
                      <p className="text-zinc-400 leading-relaxed text-sm sm:text-base">
                        {event.description}
                      </p>
                    </div>

                    {/* Image Placeholder */}
                    {/* To add real images, replace the div below with the Next.js Image component commented out inside it */}
                    <div className="w-full sm:w-[85%] aspect-[4/3] bg-zinc-900 border border-zinc-800 flex items-center justify-center rounded-sm text-center p-4 relative overflow-hidden group/img">
                      <span className="text-xs text-zinc-600 uppercase tracking-wider relative z-10">
                        {event.imagePlaceholder}
                      </span>
                      
                      {/* 
                        UNCOMMENT AND EDIT THIS WHEN YOU HAVE REAL IMAGES
                        <Image 
                          src="/your-image-path.jpg" 
                          alt={event.title}
                          fill
                          className="object-cover grayscale group-hover/img:grayscale-0 transition-all duration-700"
                        /> 
                      */}
                    </div>

                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-12 text-center border-t border-zinc-900 text-zinc-600 text-sm tracking-widest uppercase">
        <p>To Be Continued...</p>
      </footer>
    </div>
  );
}