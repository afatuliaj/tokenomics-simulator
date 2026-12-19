"use client";

export default function Header() {
  return (
    <header className="flex items-center justify-between px-8 py-4 border-b border-sg-border">
      <div className="flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/simplicity-logo-white.png"
          alt="Simplicity Group"
          className="h-6 w-auto"
        />
      </div>
    </header>
  );
}
