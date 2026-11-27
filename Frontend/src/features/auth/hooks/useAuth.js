import {useContext, useEffect} from "react";
import {AuthContext} from "../auth-context.js";
import {getMe, login, register, logout} from "../services/auth.api";

const useAuthContext = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider")
    }

    return context
}

export const AuthInitializer = ({children}) => {
    const {setUser, setLoading} = useAuthContext()

    useEffect(() => {
        let isMounted = true

        const getAndSetUser = async () => {
            try {
                const data = await getMe()
                if (isMounted) {
                    setUser(data.user)
                }
            } catch (error) {
                if (isMounted) {
                    setUser(null)

                    if (error.response?.status !== 401) {
                        console.error("Failed to restore the user session.", error)
                    }
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        getAndSetUser()

        return () => {
            isMounted = false
        }
    }, [setLoading, setUser])

    return children
}

export const useAuth = () => {
    const context = useAuthContext()
    const {user, setUser, loading, setLoading} = context


    const handleLogin = async ({email, password}) => {
        setLoading(true)

        try {
            const data = await login({email, password})
            setUser(data.user)
        } finally {
            setLoading(false)
        }

    }

    const handleRegister = async ({username, email, password}) => {
        setLoading(true)

        try {
            const data = await register({username, email, password})
            setUser(data.user)
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        setLoading(true)

        try {
            await logout()
            setUser(null)
        } finally {
            setLoading(false)
        }
    }

    return {user, loading, handleRegister, handleLogin, handleLogout}
}