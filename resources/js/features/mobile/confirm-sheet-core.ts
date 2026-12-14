import type { DeviceProfile } from './useDeviceProfile'

/** Phones get the bottom sheet; tablets and desktops keep the centred dialog. */
export type ConfirmPresentation = 'sheet' | 'dialog'

/**
 * Tablet deliberately uses the dialog: the architecture has no approved
 * tablet-specific confirmation surface, and a centred dialog is the least
 * surprising existing pattern.
 */
export function resolveConfirmPresentation(
  device: Pick<DeviceProfile, 'isPhone'>,
): ConfirmPresentation {
  return device.isPhone ? 'sheet' : 'dialog'
}

export interface ConfirmBlockState {
  pending: boolean
  loading: boolean
  disabled: boolean
}

/** A confirmation may run only when it is not already busy or disabled. */
export function canRunConfirm({ pending, loading, disabled }: ConfirmBlockState): boolean {
  return !pending && !loading && !disabled
}

export interface ConfirmActionHandlers {
  onPending: (pending: boolean) => void
  onSuccess: () => void
  onError: (error: unknown) => void
}

/**
 * Run a caller-owned confirmation action and report its lifecycle.
 *
 * Never swallows an error: a rejection is handed to `onError`. Returns the
 * outcome so callers can assert it. The action itself owns all business work.
 */
export async function runConfirmAction(
  action: () => void | Promise<void>,
  handlers: ConfirmActionHandlers,
): Promise<'success' | 'error'> {
  handlers.onPending(true)
  try {
    await action()
    handlers.onSuccess()
    return 'success'
  } catch (error) {
    handlers.onError(error)
    return 'error'
  } finally {
    handlers.onPending(false)
  }
}
