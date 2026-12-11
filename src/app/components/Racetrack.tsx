"use client";

import { useEffect, useRef } from "react";
import { startGame } from "./Game";

export default function Racetrack() {
  const ref = useRef<HTMLElement>(null);
  // game juga mengisi angka di Dashboard, jadi dicari dari <main>
  useEffect(() => {
    const main = ref.current?.closest("main");
    if (main) startGame(main);
  }, []);

  return (
    <section ref={ref}>
      <canvas id="road" width="360" height="460"></canvas>
      <div id="vig"></div>
      <div id="track" className="a" aria-live="polite"></div>
      <div id="msg">
        <h2>Yuasa Racing Game</h2>
        <h3>Become the Racer. Feel the Power.</h3>
        <p id="info">
          Izinkan kamera supaya wajahmu muncul. Gerakkan kepala ke kiri / kanan
          untuk mengarahkan motor dan menghindari motor lain.
        </p>
        <button id="go">Mulai</button>
      </div>
    </section>
  );
}
