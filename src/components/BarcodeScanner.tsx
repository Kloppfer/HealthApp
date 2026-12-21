import { useEffect, useRef, useState } from 'react'

declare global {
  // Minimal typing for the Shape Detection API (Chrome on Android, macOS).
  interface Window { BarcodeDetector?: new (opts?: { formats: string[] }) => { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> } }
}

/** Camera barcode scanner; falls back to manual entry where the browser lacks BarcodeDetector. */
export default function BarcodeScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [manual, setManual] = useState('')
  const [error, setError] = useState<string | null>(window.BarcodeDetector ? null : 'Dieser Browser kann keine Barcodes scannen. Bitte die Nummer eintippen.')

  useEffect(() => {
    if (!window.BarcodeDetector) return
    let stream: MediaStream | undefined
    let stop = false
    const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(async (s) => {
      stream = s
      if (!video.current) return
      video.current.srcObject = s
      await video.current.play()
      while (!stop) {
        try {
          const codes = await detector.detect(video.current)
          if (codes[0]) { onCode(codes[0].rawValue); return }
        } catch { /* frame not ready */ }
        await new Promise((r) => setTimeout(r, 250))
      }
    }).catch(() => setError('Kein Kamerazugriff. Bitte die Nummer eintippen.'))
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [onCode])

  return (
    <div className="card">
      {!error && <video ref={video} className="scanner" playsInline muted />}
      {error && <p className="muted small">{error}</p>}
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) onCode(manual.trim()) }}>
        <input inputMode="numeric" placeholder="Barcode-Nummer" value={manual} onChange={(e) => setManual(e.target.value)} />
        <div className="actions"><button type="submit">Suchen</button><button type="button" className="ghost" onClick={onClose}>Abbrechen</button></div>
      </form>
    </div>
  )
}
