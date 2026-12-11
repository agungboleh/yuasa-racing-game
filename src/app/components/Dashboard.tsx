"use client";
import { useState } from "react";

// taruh logo.png (opsional) di folder public
function Logo() {
  const [gagal, setGagal] = useState(false);
  return gagal ? (
    "MOTOGP"
  ) : (
    <img src="logo.png" alt="MOTOGP" onError={() => setGagal(true)} />
  );
}

export default function Dashboard() {
  return (
    <section className="dashboard">
      <svg
        id="hudbg"
        width="941"
        height="390"
        viewBox="0 0 941 390"
        fill="none"
      >
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#02050f" />
            <stop offset=".55" stopColor="#071a45" />
            <stop offset="1" stopColor="#030a1f" />
          </linearGradient>
          <linearGradient id="pnl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0d2a66" stopOpacity=".9" />
            <stop offset=".5" stopColor="#040c24" />
            <stop offset="1" stopColor="#0a2258" />
          </linearGradient>
          <filter
            id="glow"
            filterUnits="userSpaceOnUse"
            x="-20"
            y="-20"
            width="981"
            height="430"
          >
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M0 0H941V385Q770 320 565 316H376Q170 320 0 385Z"
          fill="url(#bg)"
        />
        <g>
          <path
            d="M0 62L250 62L282 98V252L318 300L300 306L262 266H48L0 214Z"
            fill="url(#pnl)"
          />
          <g stroke="#2f9bff" strokeWidth="2.5" filter="url(#glow)">
            <path d="M0 57H252L302 20H345M0 214L48 266H264L300 306M40 320H262M0 372Q140 322 330 315" />
            <path
              d="M0 232L40 278M262 78L276 94V160M12 70H70"
              stroke="#8fd4ff"
              strokeWidth="4"
            />
          </g>
          <g stroke="#1b5fc4" strokeWidth="1.5" opacity=".7">
            <path d="M0 90L22 112V200L0 222M0 130L12 140V180L0 190M214 66L262 114M230 66L270 106M60 272L84 296H96" />
          </g>
          <path
            d="M30 48L48 22H58L40 48ZM48 48L66 22H72L54 48ZM290 42L308 20H318L300 42ZM308 42L326 20H334L316 42Z"
            fill="#e4002b"
          />
        </g>
        <g transform="translate(941 0) scale(-1 1)">
          <path
            d="M0 62L250 62L282 98V252L318 300L300 306L262 266H48L0 214Z"
            fill="url(#pnl)"
          />
          <g stroke="#2f9bff" strokeWidth="2.5" filter="url(#glow)">
            <path d="M0 57H252L302 20H345M0 214L48 266H264L300 306M40 320H262M0 372Q140 322 330 315" />
            <path
              d="M0 232L40 278M262 78L276 94V160M12 70H70"
              stroke="#8fd4ff"
              strokeWidth="4"
            />
          </g>
          <g stroke="#1b5fc4" strokeWidth="1.5" opacity=".7">
            <path d="M0 90L22 112V200L0 222M0 130L12 140V180L0 190M214 66L262 114M230 66L270 106M60 272L84 296H96" />
          </g>
          <path
            d="M30 48L48 22H58L40 48ZM48 48L66 22H72L54 48ZM290 42L308 20H318L300 42ZM308 42L326 20H334L316 42Z"
            fill="#e4002b"
          />
        </g>
        <path d="M60 164H232M708 212H884" stroke="#1b5fc4" strokeWidth="1.5" />
        <path
          d="M322 58H620L662 100V252L610 314H332L280 252V100Z"
          fill="#06122e"
          stroke="#2f9bff"
          strokeWidth="5"
          filter="url(#glow)"
        />
        <path
          d="M326 66H616L654 104V249L606 307H336L288 249V104Z"
          stroke="#bfe4ff"
          strokeWidth="1.5"
        />
      </svg>
      <div
        id="brand"
        className="t"
        style={{
          left: "74px",
          top: "20px",
          fontSize: "30px",
          fontWeight: "800",
        }}
      >
        <Logo />
      </div>
      <div
        className="t"
        style={{ left: "373px", top: "18px", fontSize: "25px" }}
      >
        Waktu
      </div>
      <div
        id="vTime"
        className="t"
        style={{
          left: "464px",
          top: "12px",
          fontSize: "36px",
          fontWeight: "800",
        }}
      >
        0:00.0
      </div>
      <div className="t" style={{ left: "47px", width: "200px", top: "81px" }}>
        <b id="vSpeed" style={{ fontSize: "46px" }}>
          0
        </b>
        <br />
        km/h
      </div>
      <div className="t" style={{ left: "47px", width: "200px", top: "174px" }}>
        <b id="hGear" style={{ fontSize: "42px", color: "#ffd400" }}>
          N
        </b>
        <br />
        Gear
      </div>
      <svg
        id="hMap"
        viewBox="0 0 100 100"
        width="150"
        height="122"
        preserveAspectRatio="none"
      >
        <path
          id="trk"
          d="M20 80 L15 45 Q15 30 30 32 L48 40 Q60 45 62 30 L65 15 Q75 5 85 18 L80 40 Q70 55 82 68 Q88 85 70 88 L35 90 Q22 92 20 80Z"
        />
        <circle id="dot" r="7" cx="20" cy="80" />
      </svg>
      <div
        className="t"
        style={{ left: "696px", width: "200px", top: "224px" }}
      >
        <b id="vLean" style={{ fontSize: "34px" }}>
          0°
        </b>{" "}
        Miring
      </div>
      <div id="face">
        <video id="cam" autoPlay playsInline muted></video>
      </div>
      <div className="t" style={{ left: "50px", top: "283px" }}>
        Gas
      </div>
      <div
        className="seg"
        id="bThr"
        style={{ left: "107px", color: "#22f05a" }}
      ></div>
      <div className="t" style={{ left: "698px", top: "283px" }}>
        Rem
      </div>
      <div
        className="seg"
        id="bBrk"
        style={{ left: "759px", color: "#ff2b3d" }}
      ></div>
      <span id="score" hidden>
        0
      </span>
    </section>
  );
}
