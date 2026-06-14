import { useMemo, useState } from 'react'
import { flushSync } from 'react-dom'

import { maskWereadApiKey } from '../../lib/wereadApiKey'

interface HeroActionBarProps {
  apiKey?: string | null
  exporting: boolean
  exportError?: string | null
  onExport: () => void
  onSaveApiKey: (apiKey: string) => void
}

type ActivePanel = 'export' | 'apiKey' | null

function ExportIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M12 4v10m0 0 4-4m-4 4-4-4M5 16.5V18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1.5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  )
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M14.5 7.5a4.5 4.5 0 1 0-3.84 4.45L12 13.3V15h1.7v1.7h1.8V15h1.8v-1.7h1.2l1.5-1.5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
      <circle cx="10" cy="7.5" r="1.2" fill="currentColor" />
    </svg>
  )
}

export function HeroActionBar({
  apiKey,
  exporting,
  exportError = null,
  onExport,
  onSaveApiKey,
}: HeroActionBarProps) {
  const maskedApiKey = useMemo(() => maskWereadApiKey(apiKey), [apiKey])
  const [activePanel, setActivePanel] = useState<ActivePanel>(null)
  const [draftApiKey, setDraftApiKey] = useState(apiKey?.trim() ?? '')
  const [validationMessage, setValidationMessage] = useState<string | null>(null)

  const apiButtonLabel = maskedApiKey
    ? `打开 API Key 弹窗，当前 key 为 ${maskedApiKey}`
    : '打开 API Key 弹窗，当前未填写'

  function closePanel() {
    setActivePanel(null)
    setValidationMessage(null)
  }

  function openApiKeyPanel() {
    setDraftApiKey(apiKey?.trim() ?? '')
    setValidationMessage(null)
    setActivePanel('apiKey')
  }

  function openExportPanel() {
    setValidationMessage(null)
    setActivePanel('export')
  }

  function handleSave() {
    const nextApiKey = draftApiKey.trim()

    if (!nextApiKey) {
      setValidationMessage('请输入有效的 API Key。')
      return
    }

    onSaveApiKey(nextApiKey)
    closePanel()
  }

  function handleConfirmExport() {
    flushSync(() => {
      closePanel()
    })

    const scheduler = window.requestAnimationFrame ?? ((callback: FrameRequestCallback) => {
      callback(0)
      return 0
    })

    scheduler(() => {
      scheduler(() => {
        onExport()
      })
    })
  }

  return (
    <section className="relative inline-flex flex-col items-end" data-export-exclude="true">
      <div className="inline-flex items-center gap-2 rounded-full border border-stone-300/75 bg-white/84 px-2.5 py-2 shadow-[0_18px_50px_rgba(54,38,14,0.08)] backdrop-blur">
        <button
          type="button"
          onClick={openExportPanel}
          className={`group relative flex h-11 w-11 items-center justify-center rounded-full border bg-[linear-gradient(180deg,rgba(255,255,255,0.94),rgba(246,239,226,0.9))] text-stone-700 transition hover:border-stone-500 hover:text-stone-950 hover:shadow-[0_14px_28px_rgba(86,64,31,0.08)] ${
            activePanel === 'export' ? 'border-stone-500' : 'border-stone-300/80'
          }`}
          aria-label="打开导出弹窗"
          aria-expanded={activePanel === 'export'}
          title="导出为长图"
        >
          <ExportIcon />
          <span className="pointer-events-none absolute -bottom-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[11px] tracking-[0.18em] text-stone-500 uppercase md:block">
            Export
          </span>
        </button>

        <button
          type="button"
          onClick={openApiKeyPanel}
          className={`group relative flex h-11 w-11 items-center justify-center rounded-full border bg-[linear-gradient(180deg,rgba(255,255,255,0.94),rgba(246,239,226,0.9))] text-stone-700 transition hover:border-stone-500 hover:text-stone-950 hover:shadow-[0_14px_28px_rgba(86,64,31,0.08)] ${
            activePanel === 'apiKey' ? 'border-stone-500' : 'border-stone-300/80'
          }`}
          aria-label={apiButtonLabel}
          aria-expanded={activePanel === 'apiKey'}
          title={maskedApiKey ? `API Key ${maskedApiKey}` : '填写微信读书 API Key'}
        >
          <KeyIcon />
          {maskedApiKey ? (
            <span className="absolute -right-1 -top-1 inline-flex h-3.5 min-w-[1.15rem] items-center justify-center rounded-full bg-stone-900 px-1 text-[8px] font-medium tracking-[0.08em] text-white">
              KEY
            </span>
          ) : (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-amber-500" />
          )}
          <span className="pointer-events-none absolute -bottom-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[11px] tracking-[0.18em] text-stone-500 uppercase md:block">
            API
          </span>
        </button>
      </div>

      {activePanel === 'export' ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/18 px-5 py-8 backdrop-blur-[2px]"
          onClick={closePanel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="导出长图"
            className="w-full max-w-sm rounded-[1.7rem] border border-stone-300/80 bg-[linear-gradient(180deg,rgba(255,252,246,0.98),rgba(245,238,226,0.96))] p-5 text-left shadow-[0_28px_70px_rgba(54,38,14,0.18)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-stone-500">Export</p>
                <h3 className="mt-2 text-xl tracking-[-0.04em] text-stone-950">导出长图</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  确认后会先关闭弹窗，再把当前阅读页面保存成 PNG 长图。
                </p>
              </div>
              <button
                type="button"
                onClick={closePanel}
                className="rounded-full border border-stone-300 bg-white/85 px-3 py-1.5 text-sm text-stone-700 transition hover:border-stone-500 hover:text-stone-950"
              >
                关闭
              </button>
            </div>

            {exportError ? <p className="mt-4 text-sm text-rose-600">{exportError}</p> : null}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={handleConfirmExport}
                disabled={exporting}
                className="rounded-full bg-stone-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? '导出中…' : '确认导出长图'}
              </button>
              <button
                type="button"
                onClick={closePanel}
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm text-stone-700 transition hover:border-stone-500 hover:text-stone-950"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {activePanel === 'apiKey' ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/18 px-5 py-8 backdrop-blur-[2px]"
          onClick={closePanel}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="微信读书 API Key 设置"
            className="w-full max-w-sm rounded-[1.7rem] border border-stone-300/80 bg-[linear-gradient(180deg,rgba(255,252,246,0.98),rgba(245,238,226,0.96))] p-5 text-left shadow-[0_28px_70px_rgba(54,38,14,0.18)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-stone-500">API Key</p>
                <h3 className="mt-2 text-xl tracking-[-0.04em] text-stone-950">微信读书 API Key</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  当前浏览器里会缓存你填写的 key。若服务端环境变量已配置，这里也可以改成新的本地值。
                </p>
              </div>
              <button
                type="button"
                onClick={closePanel}
                className="rounded-full border border-stone-300 bg-white/85 px-3 py-1.5 text-sm text-stone-700 transition hover:border-stone-500 hover:text-stone-950"
              >
                关闭
              </button>
            </div>

            <label className="mt-5 block">
              <span className="mb-2 block text-sm font-medium text-stone-700">微信读书 API Key</span>
              <input
                type="password"
                value={draftApiKey}
                onChange={(event) => {
                  setDraftApiKey(event.target.value)
                  setValidationMessage(null)
                }}
                placeholder="wrk-xxxxxxxx"
                className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-stone-500"
              />
            </label>

            {validationMessage ? <p className="mt-2 text-sm text-rose-600">{validationMessage}</p> : null}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={handleSave}
                className="rounded-full bg-stone-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
              >
                保存 API Key
              </button>
              <button
                type="button"
                onClick={closePanel}
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm text-stone-700 transition hover:border-stone-500 hover:text-stone-950"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
