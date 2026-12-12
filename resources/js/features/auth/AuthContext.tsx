import { router, usePage } from '@inertiajs/react'
import type { ReactNode } from 'react'
import type { PageProps, PermissionMap, User } from '@/types'
import { grantsAction } from './permission-match'

interface AuthContextType {
    user: User | null
    can: (module: string, action: string) => boolean
    canModule: (module: string) => boolean
    hasCapability: (capability: string) => boolean
    canManageCatalog: boolean
    login: (username: string, password: string) => User | null
    loginAs: (userId: number | string) => boolean
    logout: () => void
    isAuthenticated: boolean
}

/**
 * The server is the sole authority for the authenticated user and the
 * effective company permissions. This provider is intentionally a passthrough;
 * useAuth() reads the shared Inertia props directly.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
    return <>{children}</>
}

export function useAuth(): AuthContextType {
    const { props } = usePage()
    const pageProps = props as unknown as PageProps
    const user = pageProps.auth?.user ?? null
    const permissions: PermissionMap = pageProps.permissions ?? {}

    const can = (module: string, action: string): boolean => {
        if (!user) return false

        return grantsAction(permissions?.[module], action)
    }

    const canModule = (module: string): boolean => {
        if (!user) return false

        const group = permissions?.[module]

        return !!group && Object.values(group).some(Boolean)
    }

    const hasCapability = (capability: string): boolean => {
        if (!user) return false
        return (pageProps.companyCapabilities ?? []).includes(capability)
    }

    return {
        user,
        can,
        canModule,
        hasCapability,
        canManageCatalog: pageProps.catalogManage === true,
        login: () => null,
        loginAs: () => false,
        logout: () => router.post('/logout'),
        isAuthenticated: !!user,
    }
}
