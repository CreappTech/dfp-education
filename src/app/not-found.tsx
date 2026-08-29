import Link from "next/link"
import { ParticleBackground } from "@/components/not-found/particles"

const styles = `
  :root {
    --bg-light: #EBF5F8;
    --sky-blue: #8BB2E1;
    --mid-blue: #4F809E;
    --vivid-blue: #1664F2;
    --dark-navy: #072EA5;
    --yellow: #EDE32E;
    --gold-ochre: #9E8A35;
    --text-dark: #282720;
  }

  .nf-root {
    position: relative;
    min-height: 100vh;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    font-family: var(--font-sans), Arial, Helvetica, sans-serif;
    background: radial-gradient(circle at center, var(--bg-light) 0%, #D4E8F0 100%);
    color: var(--text-dark);
  }

  .nf-container {
    position: relative;
    z-index: 2;
    text-align: center;
    padding: 2rem;
    max-width: 650px;
    width: 90%;
    background: rgba(235, 245, 248, 0.75);
    backdrop-filter: blur(8px);
    border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.8);
    box-shadow: 0 20px 40px rgba(7, 46, 165, 0.08);
    animation: nf-fadeIn 1.2s ease-out;
  }

  .nf-illustration {
    position: relative;
    width: 140px;
    height: 140px;
    margin: 0 auto 1.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .nf-halo {
    position: absolute;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: radial-gradient(circle, var(--yellow) 0%, rgba(237, 227, 46, 0) 70%);
    opacity: 0.6;
    animation: nf-pulse 3s infinite ease-in-out;
  }

  .nf-cross {
    z-index: 2;
    filter: drop-shadow(0 4px 6px rgba(158, 138, 53, 0.3));
    animation: nf-float 4s infinite ease-in-out;
    color: var(--dark-navy);
  }

  .nf-waves {
    position: absolute;
    bottom: 10px;
    width: 100px;
    height: 20px;
    background: var(--sky-blue);
    border-radius: 50%;
    opacity: 0.5;
    transform: scaleY(0.3);
    animation: nf-wave 2.5s infinite ease-in-out;
  }

  .nf-error-code {
    font-size: 6rem;
    font-weight: 700;
    line-height: 1;
    color: var(--dark-navy);
    letter-spacing: -2px;
    margin-bottom: 0.5rem;
    text-shadow: 0 2px 10px rgba(22, 100, 242, 0.15);
  }

  .nf-error-code span {
    color: var(--vivid-blue);
  }

  .nf-title {
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--mid-blue);
    margin-bottom: 1rem;
  }

  .nf-message {
    font-size: 1rem;
    line-height: 1.6;
    color: var(--text-dark);
    margin-bottom: 2rem;
  }

  .nf-message strong {
    color: var(--gold-ochre);
    font-weight: 600;
  }

  .nf-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.9rem 2rem;
    background-color: var(--vivid-blue);
    color: #ffffff;
    text-decoration: none;
    font-weight: 600;
    font-size: 1rem;
    border-radius: 50px;
    box-shadow: 0 8px 20px rgba(22, 100, 242, 0.3);
    transition: all 0.3s ease;
  }

  .nf-btn:hover {
    background-color: var(--dark-navy);
    transform: translateY(-3px);
    box-shadow: 0 12px 24px rgba(7, 46, 165, 0.4);
  }

  .nf-btn svg {
    transition: transform 0.3s ease;
  }

  .nf-btn:hover svg {
    transform: translateX(-4px);
  }

  @keyframes nf-fadeIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes nf-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
  }

  @keyframes nf-pulse {
    0%, 100% { transform: scale(0.95); opacity: 0.4; }
    50% { transform: scale(1.15); opacity: 0.8; }
  }

  @keyframes nf-wave {
    0%, 100% { transform: scaleX(1) scaleY(0.3); opacity: 0.3; }
    50% { transform: scaleX(1.3) scaleY(0.5); opacity: 0.7; }
  }

  @media (max-width: 480px) {
    .nf-container { padding: 1.5rem; }
    .nf-error-code { font-size: 4.5rem; }
    .nf-title { font-size: 1.25rem; }
    .nf-message { font-size: 0.9rem; }
    .nf-illustration { width: 110px; height: 110px; }
    .nf-cross { transform: scale(0.8); }
  }
`

function CrossIcon() {
  return (
    <svg
      className="nf-cross"
      width="64"
      height="64"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M11 2a2 2 0 0 0-2 2v5H4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h5v5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-5h5a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-5V4a2 2 0 0 0-2-2z" />
    </svg>
  )
}

export default function NotFound() {
  return (
    <div className="nf-root">
      <style>{styles}</style>
      <ParticleBackground />

      <main className="nf-container">
        <div className="nf-illustration">
          <div className="nf-halo" />
          <CrossIcon />
          <div className="nf-waves" />
        </div>

        <h1 className="nf-error-code">
          4<span>0</span>4
        </h1>
        <h2 className="nf-title">Camino no encontrado</h2>

        <p className="nf-message">
          Parece que esta página se ha extraviado. Recuerda que incluso en los
          caminos inciertos,{" "}
          <strong>Él guía tus pasos hacia aguas de reposo</strong>.
        </p>

        <Link href="/" className="nf-btn">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
          Volver al Inicio
        </Link>
      </main>
    </div>
  )
}
