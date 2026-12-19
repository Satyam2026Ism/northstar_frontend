import React from 'react'
import { HERO_VIDEO_URL } from '../utils/assetSrc'

export default function Hero() {
  return (
    <section id="top" className="relative w-full h-screen bg-deep overflow-hidden">
      <h1 className="sr-only">
        Northstar Homes — Crafted Plots, Luxury Villas and Gated Communities in Hyderabad and Visakhapatnam
      </h1>
      <video 
        src={HERO_VIDEO_URL} 
        autoPlay 
        loop 
        muted 
        playsInline 
        className="w-full h-full object-cover"
      />
    </section>
  )
}
