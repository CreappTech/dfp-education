"use client"

import { useEffect, useRef } from "react"

const COLORS = ["#8BB2E1", "#4F809E", "#1664F2", "#EDE32E", "#9E8A35"]

interface Particle {
  x: number
  y: number
  radius: number
  color: string
  speedY: number
  speedX: number
  opacity: number
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    let particles: Particle[] = []
    let raf = 0

    const resize = () => {
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }

    const makeParticle = (): Particle => ({
      x: Math.random() * width,
      y: height + Math.random() * 50,
      radius: Math.random() * 3 + 1,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      speedY: Math.random() * 1.5 + 0.5,
      speedX: (Math.random() - 0.5) * 0.5,
      opacity: Math.random() * 0.5 + 0.2,
    })

    const init = () => {
      resize()
      particles = []
      const count = Math.floor((width * height) / 18000)
      for (let i = 0; i < count; i++) {
        const p = makeParticle()
        p.y = Math.random() * height
        particles.push(p)
      }
    }

    const update = (p: Particle) => {
      p.y -= p.speedY
      p.x += p.speedX
      if (p.y < -10) {
        const np = makeParticle()
        p.x = np.x
        p.y = np.y
        p.radius = np.radius
        p.color = np.color
        p.speedY = np.speedY
        p.speedX = np.speedX
        p.opacity = np.opacity
      }
    }

    const draw = (p: Particle) => {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fillStyle = p.color
      ctx.globalAlpha = p.opacity
      ctx.fill()
      ctx.globalAlpha = 1
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height)
      particles.forEach((p) => {
        update(p)
        draw(p)
      })
      raf = requestAnimationFrame(animate)
    }

    init()
    animate()
    window.addEventListener("resize", init)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", init)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: 1,
        pointerEvents: "none",
      }}
      aria-hidden
    />
  )
}
