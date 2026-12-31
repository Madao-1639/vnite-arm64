import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import { portableStore } from '~/features/system/services/portable'

let cachedEnv: Record<string, string> | null = null
let cachedPath: string | null = null

function getRuntimeEnvFilePath(): string {
  const baseDir = portableStore.isPortableMode
    ? path.join(app.isPackaged ? path.dirname(app.getPath('exe')) : app.getAppPath(), 'app')
    : path.join(app.getPath('userData'), 'app')
  return path.join(baseDir, 'env.json')
}

function loadRuntimeEnv(): Record<string, string> {
  try {
    const filePath = getRuntimeEnvFilePath()
    if (cachedEnv && cachedPath === filePath) {
      return cachedEnv
    }
    cachedPath = filePath
    if (!fs.existsSync(filePath)) {
      cachedEnv = {}
      return cachedEnv
    }
    const raw = fs.readFileSync(filePath, 'utf-8')
    const parsed = JSON.parse(raw)
    cachedEnv =
      parsed && typeof parsed === 'object'
        ? Object.fromEntries(
            Object.entries(parsed).filter(([, v]) => typeof v === 'string' && v.trim().length > 0)
          ) as Record<string, string>
        : {}
    return cachedEnv
  } catch {
    return {}
  }
}

export function getRuntimeEnv(key: string, buildTimeFallback?: string): string {
  const local = loadRuntimeEnv()[key]
  if (local) return local
  const proc = process.env[key]
  if (proc && proc.trim().length > 0) return proc.trim()
  return buildTimeFallback || ''
}
