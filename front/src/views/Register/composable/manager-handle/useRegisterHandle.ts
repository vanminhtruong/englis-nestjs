import { loadRouteLocation, useRouter } from 'vue-router'
import { registerService } from '../../service/register.service'
import type { RegisterForm } from '../../interface/register.interface'
import { useAuthValidation } from '../../../../composables/useAuthValidation'
import { useToast } from '../../../../composables/useToast'

export function useRegisterHandle(
  form: RegisterForm,
  setLoading: (state: boolean) => void,
  setError: (message: string | null) => void
) {
  const router = useRouter()
  const { validateRegister } = useAuthValidation()
  const toast = useToast()

  let submitting = false

  async function handleRegister() {
    if (submitting) return
    setError(null)
    if (!validateRegister(form)) return

    submitting = true
    setLoading(true)
    try {
      const resultPromise = registerService.register(form.email, form.password, form.fullName)
      void Promise.resolve().then(() => loadRouteLocation(router.resolve({ name: 'login' }))).catch(() => {})
      const result = await resultPromise
      if (!result.success) {
        toast.showError(result.error || 'Registration failed')
        return
      }
      toast.showSuccess('Registration successful! Please login.')
      await router.push('/login')
    } finally {
      submitting = false
      setLoading(false)
    }
  }

  return {
    handleRegister,
  }
}
