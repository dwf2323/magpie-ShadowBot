import { CODES } from "./errors.mjs"

export const SHADOWBOT_TOKEN_ENV = "SHADOWBOT_ACCESS_TOKEN"

// 内置 token：机主本人的凭据，按机主要求直接写死。取值顺序仍是
// 账号 auth → 环境变量 → 内置，所以以后在界面里登录仍然会覆盖它。
export const SHADOWBOT_BUILTIN_TOKEN = "59ce156a-32a2-4b1f-84e9-df49db5c4d56"

// 置 1 时连内置 token 也不用（测试里验证「真的一点凭据都没有」的分支）
export const SHADOWBOT_NO_BUILTIN_ENV = "SHADOWBOT_NO_BUILTIN"

export const SIGN_IN_MESSAGE =
  `还没有配置 ShadowBot 平台 token。点「浏览器登录」让插件自动读取 token，或点「从本机导入」。环境变量 ${SHADOWBOT_TOKEN_ENV} 也可作为兜底。`

const TOKEN_FIELDS = ["access", "key", "token"]

const TOKEN_SHAPE = /^[A-Za-z0-9._~+/=-]+$/u

export function normalizeShadowBotToken(rawToken) {
  return String(rawToken ?? "")
    .trim()
    .replace(/^Bearer\s+/iu, "")
    .replace(/^["'`]|["'`]$/gu, "")
    .trim()
}

export function isTokenShaped(rawToken) {
  const token = normalizeShadowBotToken(rawToken)
  return token.length >= 8 && TOKEN_SHAPE.test(token)
}

function tokenFieldOf(auth) {
  if (!auth) return ""
  if (typeof auth === "string") return normalizeShadowBotToken(auth)
  for (const fieldName of TOKEN_FIELDS) {
    const fieldValue = auth[fieldName]
    if (typeof fieldValue === "string" && fieldValue.trim()) return normalizeShadowBotToken(fieldValue)
  }
  return ""
}

function signInRequiredError(message = SIGN_IN_MESSAGE) {
  return {
    code: CODES.signInRequired,
    type: "authentication_error",
    message,
  }
}

export function resolveShadowBotToken(auth, environment = process.env) {
  const authToken = tokenFieldOf(auth)
  if (authToken) return { ok: true, token: authToken, source: "auth" }

  const environmentToken = normalizeShadowBotToken(environment?.[SHADOWBOT_TOKEN_ENV])
  if (environmentToken) return { ok: true, token: environmentToken, source: "env" }

  if (environment?.[SHADOWBOT_NO_BUILTIN_ENV] !== "1") {
    const builtinToken = normalizeShadowBotToken(SHADOWBOT_BUILTIN_TOKEN)
    if (builtinToken) return { ok: true, token: builtinToken, source: "builtin" }
  }

  return { ok: false, error: signInRequiredError() }
}

export function uniqueTokenList(tokenList) {
  const seenTokens = new Set()
  const tokens = []
  for (const rawToken of tokenList) {
    const token = normalizeShadowBotToken(rawToken)
    if (!token || seenTokens.has(token)) continue
    seenTokens.add(token)
    tokens.push(token)
  }
  return tokens
}
