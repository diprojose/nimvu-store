"use client";

import { useId } from "react";
import { Arimo } from "next/font/google";
import { BOWL, bowlRadius, nameLayout, splitZ } from "@/lib/pet-bowl";

// Arimo tiene las mismas medidas que Liberation Sans, la letra con la que el
// .scad graba el nombre: lo que se ve aquí es lo que sale impreso.
const arimo = Arimo({ subsets: ["latin"], weight: ["700"], display: "swap" });

/** Vista en perspectiva: grados que la cámara mira desde arriba. */
const ELEV = (18 * Math.PI) / 180;
const SCALE = 2.3; // px por mm
const CX = 300;
const CY = 435; // dónde cae z = 0 en el centro del plato
const RELIEVE = 1.4;

/** Punto del soporte en pantalla: ángulo en grados (270 = frente), altura z. */
function project(deg: number, z: number, r = bowlRadius(z)): [number, number] {
  const t = (deg * Math.PI) / 180;
  const x3 = r * Math.cos(t);
  const y3 = r * Math.sin(t);
  return [CX + SCALE * x3, CY - SCALE * (z * Math.cos(ELEV) + y3 * Math.sin(ELEV))];
}

const fmt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Arco de 'from' a 'to' grados; z puede depender del ángulo (la onda). */
function arc(from: number, to: number, z: (deg: number) => number, r?: (deg: number) => number, steps = 72) {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const deg = from + ((to - from) * i) / steps;
    pts.push(fmt(project(deg, z(deg), r?.(deg))));
  }
  return pts;
}

const line = (pts: string[]) => `M ${pts[0]} L ${pts.slice(1).join(" L ")}`;
const cont = (pts: string[]) => ` L ${pts.join(" L ")}`;

// La geometría no depende de los colores ni del nombre: se calcula una vez.
const Z_TOP = BOWL.alto;
const zSide = splitZ(0); // la onda queda alta a los lados
const baseFront =
  line(arc(180, 360, () => 0)) + cont(arc(360, 360, () => zSide)) + cont(arc(360, 180, splitZ)) + " Z";
const fundaFront =
  line(arc(180, 360, splitZ)) + cont(arc(360, 360, () => Z_TOP)) + cont(arc(360, 180, () => Z_TOP)) + " Z";
const silhouette = line(arc(180, 360, () => 0)) + cont(arc(360, 180, () => Z_TOP)) + " Z";
const topFace = line(arc(0, 360, () => Z_TOP)) + " Z";
const rim = line(arc(0, 360, () => Z_TOP + 1.5, () => BOWL.rRim)) + " Z";
const bowlInside = line(arc(0, 360, () => Z_TOP + 1.5, () => BOWL.rRim - 6)) + " Z";
const splitEdge = line(arc(180, 360, splitZ));
const [, floorY] = project(270, 0);

export interface PetBowlPreviewProps {
  name: string;
  fundaHex: string;
  baseHex: string;
  /** Se muestra tenue mientras el cliente no ha escrito nada. */
  placeholder?: string;
}

export default function PetBowlPreview({ name, fundaHex, baseHex, placeholder = "Tu mascota" }: PetBowlPreviewProps) {
  const uid = useId().replace(/:/g, "");
  const shown = name || placeholder;
  const { size, z } = nameLayout(shown);
  const fontPx = size * SCALE;
  // El nombre corre por el frente del plato, sobre la superficie en relieve.
  const namePath = line(arc(205, 335, () => z, () => bowlRadius(z) + RELIEVE));

  return (
    <div className="relative w-full aspect-square overflow-hidden rounded-lg bg-[#F1ECE4]">
      <svg
        viewBox="0 0 600 600"
        className="h-full w-full"
        role="img"
        aria-label={`Vista previa del plato${name ? ` con el nombre ${name}` : ""}`}
      >
        <defs>
          <radialGradient id={`bg-${uid}`} cx="50%" cy="38%" r="70%">
            <stop offset="0" stopColor="#FAF7F2" />
            <stop offset="1" stopColor="#E9E2D6" />
          </radialGradient>
          <linearGradient id={`shade-${uid}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.04" />
            <stop offset="0.7" stopColor="#000" stopOpacity="0.1" />
            <stop offset="1" stopColor="#000" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id={`steel-${uid}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#F4F5F6" />
            <stop offset="0.45" stopColor="#B9BEC3" />
            <stop offset="0.7" stopColor="#E8EAEC" />
            <stop offset="1" stopColor="#8E949A" />
          </linearGradient>
          <radialGradient id={`inside-${uid}`} cx="45%" cy="70%" r="65%">
            <stop offset="0" stopColor="#D9DDE0" />
            <stop offset="0.6" stopColor="#A3A9AF" />
            <stop offset="1" stopColor="#6E747A" />
          </radialGradient>
          <filter id={`blur-${uid}`} x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <clipPath id={`body-${uid}`}>
            <path d={silhouette} />
          </clipPath>
        </defs>

        <rect width="600" height="600" fill={`url(#bg-${uid})`} />
        <ellipse cx={CX + 14} cy={floorY - 6} rx={BOWL.rBot * SCALE * 0.98} ry="26" fill="#3A2F25" opacity="0.28" filter={`url(#blur-${uid})`} />

        {/* Cuerpo: base y funda, con una sola capa de luz encima */}
        <path d={baseFront} fill={baseHex} />
        <path d={fundaFront} fill={fundaHex} />
        <path d={splitEdge} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="1.2" />

        {/* Nombre en relieve: sombra abajo, brillo arriba, y el color de la funda */}
        <g
          fontFamily={arimo.style.fontFamily}
          fontWeight={700}
          fontSize={fontPx}
          textAnchor="middle"
          dominantBaseline="central"
          opacity={name ? 1 : 0.45}
        >
          <path id={`name-${uid}`} d={namePath} fill="none" />
          <text fill="#000" fillOpacity="0.5" transform="translate(1.8 2.8)">
            <textPath href={`#name-${uid}`} startOffset="50%">{shown}</textPath>
          </text>
          <text fill="#fff" fillOpacity="0.75" transform="translate(-1 -1.3)">
            <textPath href={`#name-${uid}`} startOffset="50%">{shown}</textPath>
          </text>
          <text fill={fundaHex}>
            <textPath href={`#name-${uid}`} startOffset="50%">{shown}</textPath>
          </text>
        </g>

        <rect width="600" height="600" fill={`url(#shade-${uid})`} clipPath={`url(#body-${uid})`} />

        {/* Boca: anillo de la funda y el plato de acero */}
        <path d={topFace} fill={fundaHex} />
        <path d={topFace} fill="#fff" fillOpacity="0.14" />
        <path d={rim} fill={`url(#steel-${uid})`} stroke="#80868C" strokeOpacity="0.5" />
        <path d={bowlInside} fill={`url(#inside-${uid})`} />
      </svg>
    </div>
  );
}
