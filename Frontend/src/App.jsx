import {RouterProvider} from "react-router"
import {router} from "./app.routes.jsx"
import {AuthProvider} from "./features/auth/auth.context.jsx"
import {AuthInitializer} from "./features/auth/hooks/useAuth.js"

function App() {
  return (
    <AuthProvider>
      <AuthInitializer>
        <RouterProvider router = {router} />
      </AuthInitializer>
    </AuthProvider>
  )
}

export default App
