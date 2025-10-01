import { FormEvent, useCallback, useMemo, useState } from 'react'
import './App.css'

type ExtractionRow = Record<string, string | number | null | undefined>

type ExtractionResponse = {
  rows?: ExtractionRow[]
  downloadUrl?: string
  totals?: {
    processed?: number
    deduplicated?: number
  }
  message?: string
}

type UploadState = 'idle' | 'ready' | 'uploading' | 'success' | 'error'

const PRIORITY_COLUMNS = [
  'Mã v?n don',
  'Mã don hàng',
  'Lo?i hình v?n chuy?n',
  'Tên shop',
  'Ð?a ch? shop',
  'SÐT shop',
  'Tên ngu?i mua',
  'Ð?a ch? ngu?i mua',
  'File',
  'Trang',
  'Phi?u_th?'
]

const formatNumber = (value?: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('vi-VN') : '—'

export default function App() {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState<UploadState>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [results, setResults] = useState<ExtractionRow[]>([])
  const [downloadUrl, setDownloadUrl] = useState<string | undefined>(undefined)
  const [totals, setTotals] = useState<ExtractionResponse['totals']>()
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const columns = useMemo(() => {
    if (!results.length) {
      return PRIORITY_COLUMNS
    }
    const dynamicColumns = new Set<string>()
    for (const row of results) {
      Object.keys(row).forEach((key) => dynamicColumns.add(key))
    }
    const ordered = [
      ...PRIORITY_COLUMNS.filter((key) => dynamicColumns.has(key)),
      ...Array.from(dynamicColumns).filter((key) => !PRIORITY_COLUMNS.includes(key))
    ]
    return ordered.length ? ordered : PRIORITY_COLUMNS
  }, [results])

  const resetState = useCallback(() => {
    setErrorMessage(null)
    setSuccessMessage(null)
    setResults([])
    setTotals(undefined)
    setDownloadUrl(undefined)
  }, [])

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null
    setFile(selected)
    resetState()
    setStatus(selected ? 'ready' : 'idle')
  }, [resetState])

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (!file) {
        setErrorMessage('Vui lòng ch?n m?t file PDF phi?u giao hàng.')
        setStatus('error')
        return
      }

      const formData = new FormData()
      formData.append('file', file)

      const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
      const endpoint = apiBase ? ${apiBase.replace(/\/?$/, '')}/api/extract : '/api/extract'

      try {
        setStatus('uploading')
        const response = await fetch(endpoint, {
          method: 'POST',
          body: formData
        })

        if (!response.ok) {
          throw new Error(
            Yêu c?u th?t b?i v?i mã . Ki?m tra l?i d?ch v? backend.
          )
        }

        const payload = (await response.json()) as ExtractionResponse
        const rows = Array.isArray(payload.rows) ? payload.rows : []

        setResults(rows)
        setTotals(payload.totals)
        setDownloadUrl(payload.downloadUrl)
        setSuccessMessage(payload.message ?? Ðã x? lý  dòng d? li?u.)
        setStatus('success')
      } catch (error) {
        console.error('Upload failed', error)
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Không th? g?i yêu c?u. Vui lòng ki?m tra l?i k?t n?i ho?c backend.'
        )
        setStatus('error')
      }
    },
    [file]
  )

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1>Shipping Slip Extractor</h1>
          <p>
            T?i lên phi?u giao hàng PDF d? trích xu?t thông tin don hàng. ?ng d?ng frontend này
            k?t n?i v?i d?ch v? backend Python c?a b?n.
          </p>
        </div>
      </header>

      <section className="card">
        <form className="upload" onSubmit={handleSubmit}>
          <label className="upload__label" htmlFor="pdf-input">
            File PDF phi?u giao hàng
          </label>
          <input
            id="pdf-input"
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            required
          />

          <p className="upload__hint">
            H? tr? m?t file PDF m?i l?n. Backend có th? m? r?ng d? nh?n nhi?u file ho?c nén ZIP.
          </p>

          <div className="upload__actions">
            <button type="submit" disabled={status === 'uploading'}>
              {status === 'uploading' ? 'Ðang x? lý…' : 'G?i lên backend'}
            </button>
          </div>
        </form>

        {status === 'error' && errorMessage && (
          <div className="status status--error">{errorMessage}</div>
        )}

        {status === 'success' && successMessage && (
          <div className="status status--success">
            {successMessage}
            {totals && (
              <span className="status__meta">
                T?ng phi?u: {formatNumber(totals.processed)} — Sau lo?i trùng: {formatNumber(totals.deduplicated)}
              </span>
            )}
          </div>
        )}

        {downloadUrl && (
          <a className="download" href={downloadUrl} target="_blank" rel="noopener noreferrer">
            T?i file Excel k?t qu?
          </a>
        )}
      </section>

      <section className="card">
        <h2>K?t qu? trích xu?t</h2>
        {!results.length ? (
          <p className="empty">Chua có d? li?u d? hi?n th?.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((row, index) => (
                  <tr key={index}>
                    {columns.map((column) => (
                      <td key={column}>{String(row[column] ?? '—')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Hu?ng d?n tích h?p backend</h2>
        <ol>
          <li>
            Ð?m b?o API Python (FastAPI/Flask) cung c?p endpoint <code>POST /api/extract</code> nh?n
            tru?ng <code>file</code> ki?u PDF.
          </li>
          <li>
            Tr? v? JSON g?m <code>rows</code>, <code>totals</code> (tu? ch?n) và <code>downloadUrl</code>{' '}
            n?u có file Excel.
          </li>
          <li>
            Thi?t l?p bi?n môi tru?ng <code>VITE_API_BASE_URL</code> khi build n?u frontend và backend
            ch?y trên domain khác nhau.
          </li>
        </ol>
      </section>
    </div>
  )
}
