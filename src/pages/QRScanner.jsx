import { useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import './QRScanner.css'

const TABLE_NAME = 'students'
const ID_COLUMN = 'student_code'
const COLUMN_DAY_1 = '1st_day'
const COLUMN_DAY_2 = '2nd_day'

const cameraConfig = {
  fps: 10,
  qrbox: { width: 260, height: 260 },
  aspectRatio: 1.0
}

const startConfig = { facingMode: 'environment' }

function QRScanner({ embedded = false }) {
  const scannerId = useMemo(() => `qr-scanner-${Math.random().toString(36).slice(2)}`, [])
  const scannerRef = useRef(null)
  const html5QrcodeRef = useRef(null)
  const [isScanning, setIsScanning] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState(null)
  const [manualId, setManualId] = useState('')

  const stopScanner = async () => {
    if (html5QrcodeRef.current) {
      try {
        await html5QrcodeRef.current.stop()
      } catch {
        // Ignore stop errors when camera is already closed.
      }

      try {
        await html5QrcodeRef.current.clear()
      } catch {
        // Ignore clear errors.
      }

      html5QrcodeRef.current = null
    }

    setIsScanning(false)
  }

  const updateStudent = async (studentId) => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus({ type: 'error', text: 'Supabase is not configured.' })
      return
    }

    const trimmedId = studentId.trim()
    if (!trimmedId) {
      setStatus({ type: 'error', text: 'Student code is empty.' })
      return
    }

    setIsProcessing(true)
    setStatus(null)

    const { data: student, error: fetchError } = await supabase
      .from(TABLE_NAME)
      .select(`${ID_COLUMN}, ${COLUMN_DAY_1}, ${COLUMN_DAY_2}`)
      .eq(ID_COLUMN, trimmedId)
      .maybeSingle()

    if (fetchError) {
      setStatus({ type: 'error', text: fetchError.message || 'Unable to fetch student.' })
      setIsProcessing(false)
      return
    }

    if (!student) {
      setStatus({ type: 'error', text: 'Student not found.' })
      setIsProcessing(false)
      return
    }

    if (student[COLUMN_DAY_1] || student[COLUMN_DAY_2]) {
      setStatus({ type: 'warning', text: 'QR already used. Entry blocked.' })
      setIsProcessing(false)
      await stopScanner()
      return
    }

    const timestamp = new Date().toISOString()
    const { error: updateError } = await supabase
      .from(TABLE_NAME)
      .update({ [COLUMN_DAY_1]: timestamp, [COLUMN_DAY_2]: timestamp })
      .eq(ID_COLUMN, trimmedId)

    if (updateError) {
      setStatus({ type: 'error', text: updateError.message || 'Unable to update entry.' })
      setIsProcessing(false)
      return
    }

    setStatus({ type: 'success', text: `Entry granted for ${trimmedId}.` })
    setIsProcessing(false)
    await stopScanner()
  }

  const handleScan = async (decodedText) => {
    if (isProcessing) return
    await updateStudent(decodedText)
  }

  const startScanner = async () => {
    if (isScanning || !scannerRef.current) return

    setStatus(null)

    const { Html5Qrcode } = await import('html5-qrcode')
    const instance = new Html5Qrcode(scannerId)

    html5QrcodeRef.current = instance
    setIsScanning(true)

    try {
      await instance.start(startConfig, cameraConfig, handleScan)
    } catch (error) {
      setStatus({ type: 'error', text: error?.message || 'Unable to start camera.' })
      setIsScanning(false)
    }
  }

  useEffect(() => {
    return () => {
      void stopScanner()
    }
  }, [])

  const handleManualSubmit = async (event) => {
    event.preventDefault()
    if (isProcessing) return
    await updateStudent(manualId)
  }

  const containerClassName = embedded ? 'qr-embedded' : 'qr-page'

  return (
    <div className={containerClassName}>
      <div className="qr-card">
        <div className="qr-header">
          <h1>QR Gate Pass</h1>
          <p>Scan a student QR to mark entry once.</p>
        </div>

        <div className="qr-body">
          <div className="qr-view">
            <div ref={scannerRef} id={scannerId} className="qr-scanner" />
            <div className="qr-actions">
              <button type="button" onClick={startScanner} disabled={isScanning || isProcessing}>
                Start Scanner
              </button>
              <button type="button" onClick={stopScanner} disabled={!isScanning}>
                Stop Scanner
              </button>
            </div>
          </div>

          <form className="qr-manual" onSubmit={handleManualSubmit}>
            <label htmlFor="studentId">Manual student code</label>
            <input
              id="studentId"
              type="text"
              value={manualId}
              onChange={(event) => setManualId(event.target.value)}
              placeholder="Enter student code"
            />
            <button type="submit" disabled={isProcessing}>Mark Entry</button>
          </form>
        </div>

        {status && (
          <div className={`qr-status ${status.type}`}>
            {status.text}
          </div>
        )}
      </div>
    </div>
  )
}

export default QRScanner
