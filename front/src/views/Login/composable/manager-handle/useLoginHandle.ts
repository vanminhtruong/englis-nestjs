import { loadRouteLocation, useRouter } from 'vue-router'
import { loginService } from '../../service/login.service'
import type { LoginForm } from '../../interface/login.interface'
import { useAuthValidation } from '../../../../composables/useAuthValidation'
import { useToast } from '../../../../composables/useToast'
import { saveRememberedLogin, clearRememberedLogin } from '../../../../utils/credentialVault'

async function saveCredentialInBrowser(email: string, password: string) {
  try {
    const PasswordCredentialCtor = (window as any).PasswordCredential
    if (PasswordCredentialCtor && navigator.credentials?.store) {
      await navigator.credentials.store(
        new PasswordCredentialCtor({ id: email, password, name: email })
      )
    }
  } catch {
    // Unsupported browser or blocked: the browser's own save prompt still works.
  }
}

let rememberedLoginWork: Promise<void> = Promise.resolve()

function persistRememberedLogin(email: string, password: string, rememberMe: boolean) {
  try {
    if (rememberMe) localStorage.setItem('rememberedEmail', email)
    else localStorage.removeItem('rememberedEmail')
  } catch {
    // Blocked browser storage must not prevent navigation after login.
  }
  // Preserve the ordering of saves and clears, but don't wait on IndexedDB or
  // a browser password-manager dialog before navigating into the signed-in app.
  rememberedLoginWork = rememberedLoginWork.then(() => rememberMe
    ? saveRememberedLogin(email, password)
    : clearRememberedLogin()).catch(() => {})
  if (rememberMe) void saveCredentialInBrowser(email, password)
}

export function useLoginHandle(
  form: LoginForm,
  setLoading: (state: boolean) => void,
  setError: (message: string | null) => void
) {
  const router = useRouter()
  const { validateLogin } = useAuthValidation()
  const toast = useToast()

  let submitting = false

  async function handleLogin() {
    if (submitting) return
    setError(null)
    if (!validateLogin(form)) return

    const { email, password, rememberMe } = form
    submitting = true
    setLoading(true)
    try {
      const resultPromise = loginService.login(email, password, rememberMe)
      // The route assets are public; only authentication can unlock navigation.
      void Promise.resolve().then(() => loadRouteLocation(router.resolve({ name: 'vocabulary' }))).catch(() => {})
      const result = await resultPromise
      if (!result.success) {
        toast.showError(result.error || 'Login failed')
        return
      }
      toast.showSuccess('Login successful')
      const navigation = router.push('/vocabulary')
      persistRememberedLogin(email, password, rememberMe)
      await navigation
    } finally {
      submitting = false
      setLoading(false)
    }
  }

  return {
    handleLogin,
  }
}
