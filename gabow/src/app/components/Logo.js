"use client";

import Image from "next/image";
import { Slide } from "react-awesome-reveal";

export default function Logo() {
  return (
    <Slide direction="left" duration={500} triggerOnce className="absolute top-4 left-4 z-10">
      <div className="flex items-center rounded-2xl border border-white/60 bg-white/95 px-4 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.14)] backdrop-blur-xl">
        <Image
          src="/gabow_ligth.png"
          alt="Gabow"
          width={140}
          height={56}
          priority
          className="h-9 w-auto"
        />
      </div>
    </Slide>
  );
}
