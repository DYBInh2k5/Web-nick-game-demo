import React from 'react';

export function HeroSection() {
  return (
    <section
      className="relative h-[400px] flex items-center text-center text-white bg-cover bg-center"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0.6)), url('https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/301a7542-23d2-4e0c-9fc7-16be0e110c10.png')",
      }}
    >
      <div className="max-w-[800px] mx-auto px-5">
        <h1 className="text-4xl md:text-5xl font-bold mb-5 leading-tight">
          Premium Gaming Accounts Marketplace
        </h1>
        <p className="text-lg md:text-xl text-gray-200 mb-7">
          Buy and sell verified gaming accounts with complete security and instant delivery
        </p>
        <a
          href="#buy"
          className="inline-block px-7 py-3 bg-[#4a6fa5] hover:bg-[#3c5b8a] text-white rounded-md text-lg font-semibold transition transform hover:-translate-y-0.5 shadow-lg"
        >
          Explore Now
        </a>
      </div>
    </section>
  );
}
