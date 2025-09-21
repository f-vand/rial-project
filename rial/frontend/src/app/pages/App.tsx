import React from 'react'

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="px-6 py-4 shadow-sm bg-white">
        <h1 className="text-xl font-semibold">Rial Portal</h1>
        <p className="text-sm text-gray-600">Multi-tenant FINTRAC compliance portal</p>
      </header>
      <main className="p-6 space-y-6">
        <section className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl p-4 bg-white shadow">
            <h2 className="font-semibold mb-2">Health (API)</h2>
            <pre id="health" className="text-sm bg-gray-100 p-3 rounded">Click the button…</pre>
            <button
              className="mt-3 inline-flex items-center px-3 py-2 rounded-lg bg-black text-white"
              onClick={async ()=>{
                const res = await fetch('/api/v1/health', { headers: { 'X-Company-ID': '1' } })
                const data = await res.json()
                ;(document.getElementById('health') as HTMLElement).textContent = JSON.stringify(data, null, 2)
              }}
            >Check health</button>
          </div>
          <div className="rounded-2xl p-4 bg-white shadow">
            <h2 className="font-semibold mb-2">CodeSets (example)</h2>
            <code className="text-xs">GET /api/v1/codesets/currency/values</code>
          </div>
        </section>
      </main>
    </div>
  )
}
